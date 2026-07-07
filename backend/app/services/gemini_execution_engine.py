"""Real Gemini execution engine (Phase 6).

Implements the Phase 4 :class:`~.execution_registry.ExecutionEngine` protocol
with actual Gemini calls. Installed at startup via
``execution_registry.set_engine(GeminiExecutionEngine())`` — nothing else in
the execution or workflow layer changes.

Reuse contract:
- Client/auth/config: the module-level :data:`~.gemini_service.gemini_service`
  already calls ``genai.configure`` with the API key. This engine creates NO
  second client; per-call ``GenerativeModel`` instances ride the same
  configured ``genai`` module (needed because model name + system prompt vary
  per execution type).
- Parsing: :meth:`GeminiService._extract_json` — the existing
  markdown-fence/prose-tolerant JSON extractor.
- Prompts: entirely from the execution registry's ``PreparedExecution``;
  no prompt text lives here.
- Validation: :func:`~.workflow_validation.validate_output` — the same
  deterministic gate the workflow engine uses (schema, required fields,
  empties, character limits, duplicates, leaked placeholders).

Safety: this class is a pure function of ``PreparedExecution``. It holds no
DB session and cannot touch tasks, workflows, or any table — persistence and
state transitions remain exclusively in ExecutionService / WorkflowEngine.

Retry policy: only transient transport failures (network, timeout, 429, 5xx)
are retried, with exponential backoff. Validation failures, schema failures
and prompt/config failures are never retried — retrying them cannot succeed
and would only burn quota.
"""

import json
import logging
import time
from typing import Any, Optional

import google.generativeai as genai

from ..core.config import settings
from .execution_registry import EngineResult, PreparedExecution
from .gemini_service import gemini_service
from .workflow_validation import validate_output

logger = logging.getLogger(__name__)

#: Used when neither the template nor configuration names a model.
DEFAULT_MODEL = "gemini-2.5-pro"

#: USD per 1M tokens (input, output) — published list prices, kept only for
#: the optional cost *estimate* in usage metadata. Unknown models yield None.
_PRICE_PER_MTOK: dict[str, tuple[float, float]] = {
    "gemini-2.5-pro": (1.25, 10.00),
    "gemini-2.5-flash": (0.30, 2.50),
}

#: Exception class names treated as transient (retryable). Matched by name so
#: we don't hard-depend on google.api_core's exception hierarchy.
_TRANSIENT_EXCEPTION_NAMES = {
    "ResourceExhausted",      # 429
    "TooManyRequests",        # 429
    "ServiceUnavailable",     # 503
    "InternalServerError",    # 500
    "BadGateway",             # 502
    "GatewayTimeout",         # 504
    "DeadlineExceeded",       # timeout
    "RetryError",
    "ConnectionError",
    "TimeoutError",
}


def _is_transient(exc: Exception) -> bool:
    """Retry only transport-level failures: network, timeouts, 429, 5xx."""
    for klass in type(exc).__mro__:
        if klass.__name__ in _TRANSIENT_EXCEPTION_NAMES:
            return True
    code = getattr(exc, "code", None)
    if code is None:
        return False
    try:
        status = int(code() if callable(code) else code)  # grpc enums call, http ints don't
    except (TypeError, ValueError):
        return False
    return status == 429 or 500 <= status <= 599


class GeminiExecutionEngine:
    """ExecutionEngine implementation backed by real Gemini calls."""

    name = "gemini"

    def __init__(self, max_attempts: int = 3, base_delay_seconds: float = 1.0):
        self.max_attempts = max_attempts
        self.base_delay_seconds = base_delay_seconds

    # -- model selection --------------------------------------------------------

    @staticmethod
    def resolve_model(prepared: PreparedExecution) -> str:
        """Template preference > GEMINI_EXECUTION_MODEL setting > default.
        Overridable per environment without any code change."""
        return (
            prepared.model_preference
            or getattr(settings, "GEMINI_EXECUTION_MODEL", "")
            or DEFAULT_MODEL
        )

    # -- protocol ----------------------------------------------------------------

    def execute(self, prepared: PreparedExecution) -> EngineResult:
        if not settings.GEMINI_API_KEY or gemini_service.model is None:
            # Prompt/config failure — never retried.
            return EngineResult(
                succeeded=False,
                error="Gemini is not configured (GEMINI_API_KEY missing)",
                engine=self.name,
            )

        model_name = self.resolve_model(prepared)
        # The output contract travels with the request so the model returns
        # exactly the registered schema. This is engine mechanics, not a
        # prompt template — those stay in the execution registry.
        contract = (
            "\n\nReturn ONLY a JSON object that matches this JSON schema "
            "exactly (no markdown, no commentary):\n"
            + json.dumps(prepared.expected_schema)
        )

        started = time.perf_counter()
        raw_text: Optional[str] = None
        transport_attempts = 0

        for attempt in range(1, self.max_attempts + 1):
            transport_attempts = attempt
            try:
                model = genai.GenerativeModel(
                    model_name,
                    system_instruction=prepared.system_prompt,
                    generation_config={"response_mime_type": "application/json"},
                )
                response = model.generate_content(prepared.user_prompt + contract)
                raw_text = response.text
                usage = self._usage(response, model_name, started, attempt)
                break
            except Exception as exc:
                if _is_transient(exc) and attempt < self.max_attempts:
                    delay = self.base_delay_seconds * (2 ** (attempt - 1))
                    logger.warning(
                        "transient Gemini failure (attempt %d/%d, retrying in %.1fs): %s",
                        attempt, self.max_attempts, delay, exc,
                    )
                    time.sleep(delay)
                    continue
                logger.error("Gemini call failed (%s): %s", type(exc).__name__, exc)
                return EngineResult(
                    succeeded=False,
                    error=f"{type(exc).__name__}: {exc}",
                    engine=self.name,
                    model_used=model_name,
                    usage=self._usage(None, model_name, started, attempt),
                )

        # Parse — reuses the existing fence/prose-tolerant extractor, which
        # also covers "invalid markdown" wrapping. Non-retryable on failure.
        parsed = gemini_service._extract_json(raw_text or "")
        if not isinstance(parsed, dict):
            return EngineResult(
                succeeded=False,
                error="malformed response: Gemini did not return a JSON object",
                raw_output=(raw_text or "")[:20000],
                engine=self.name,
                model_used=model_name,
                usage=usage,
            )

        # Validate BEFORE the result is stored anywhere. Same gate as the
        # workflow engine; failures are final (never retried).
        report = validate_output(prepared.execution_type.value, parsed)
        if not report.valid:
            return EngineResult(
                succeeded=False,
                error="output validation failed: " + "; ".join(report.issues),
                raw_output=(raw_text or "")[:20000],
                engine=self.name,
                model_used=model_name,
                usage=usage,
            )

        return EngineResult(
            succeeded=True,
            output=parsed,
            raw_output=(raw_text or "")[:20000],
            engine=self.name,
            model_used=model_name,
            usage=usage,
        )

    # -- usage metadata --------------------------------------------------------

    def _usage(self, response: Any, model_name: str, started: float,
               transport_attempts: int) -> dict[str, Any]:
        prompt_tokens: Optional[int] = None
        completion_tokens: Optional[int] = None
        meta = getattr(response, "usage_metadata", None)
        if meta is not None:
            prompt_tokens = getattr(meta, "prompt_token_count", None)
            completion_tokens = getattr(meta, "candidates_token_count", None)

        estimated_cost_usd: Optional[float] = None
        price = _PRICE_PER_MTOK.get(model_name)
        if price and prompt_tokens is not None and completion_tokens is not None:
            estimated_cost_usd = round(
                (prompt_tokens * price[0] + completion_tokens * price[1]) / 1_000_000,
                6,
            )

        return {
            "model": model_name,
            "latency_ms": int((time.perf_counter() - started) * 1000),
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "estimated_cost_usd": estimated_cost_usd,  # list-price estimate
            "transport_attempts": transport_attempts,
        }
