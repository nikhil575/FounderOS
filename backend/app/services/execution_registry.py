"""Execution type + prompt registry (Phase 4).

Single source of truth for WHAT the execution engine can do:

- :class:`ExecutionType` — every supported action, registered centrally.
- :class:`PromptTemplate` — the prompt contract each type owns (system prompt,
  user prompt with ``{variables}``, expected output schema, future model
  preference). No prompt is hardcoded anywhere else.
- :class:`ExecutionEngine` — the ONE interface Phase 5 implements with Gemini.
  Until then :class:`StubEngine` exercises the full pipeline end-to-end with
  deterministic placeholder output.

Adding a new action = add an enum member + a ``PromptTemplate`` entry here.
Nothing else (models, queue, router) changes.
"""

import string
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Optional, Protocol


class ExecutionType(str, Enum):
    """Every action the engine can execute. Values are the wire format used
    in ``execution_tasks.execution_type`` and the public API."""

    generate_app_store_description = "generate_app_store_description"
    generate_play_store_description = "generate_play_store_description"
    rewrite_short_description = "rewrite_short_description"
    generate_keywords = "generate_keywords"
    generate_metadata = "generate_metadata"
    generate_release_notes = "generate_release_notes"
    generate_changelog = "generate_changelog"
    generate_marketing_copy = "generate_marketing_copy"
    generate_screenshot_copy = "generate_screenshot_copy"
    generate_feature_graphic_copy = "generate_feature_graphic_copy"
    generate_social_launch_posts = "generate_social_launch_posts"
    generate_product_hunt_copy = "generate_product_hunt_copy"
    generate_press_kit = "generate_press_kit"
    generate_faq = "generate_faq"
    generate_website_hero_copy = "generate_website_hero_copy"
    generate_email_campaign = "generate_email_campaign"
    generate_localization = "generate_localization"
    generate_aso_checklist = "generate_aso_checklist"
    generate_launch_checklist = "generate_launch_checklist"


@dataclass(frozen=True)
class PromptTemplate:
    """The prompt contract one execution type owns.

    ``user_prompt`` interpolates ``{variable}`` placeholders; ``variables``
    documents each placeholder. ``expected_schema`` is the JSON schema the
    engine's structured output must satisfy (handed to Gemini as
    ``responseSchema`` in Phase 5).
    """

    system_prompt: str
    user_prompt: str
    variables: dict[str, str]  # name -> description
    expected_schema: dict[str, Any]
    model_preference: Optional[str] = None
    version: int = 1

    def required_variables(self) -> set[str]:
        """Placeholder names the user_prompt actually interpolates."""
        return {
            name
            for _, name, _, _ in string.Formatter().parse(self.user_prompt)
            if name
        }

    def render(self, context: dict[str, Any]) -> str:
        """Interpolate ``context`` into the user prompt.

        Raises ``KeyError`` listing every missing variable, so callers can
        surface a precise validation error before anything is queued.
        """
        missing = self.required_variables() - context.keys()
        if missing:
            raise KeyError(
                "missing prompt variables: " + ", ".join(sorted(missing))
            )
        return self.user_prompt.format(**{k: context[k] for k in self.required_variables()})


_BASE_SYSTEM = (
    "You are FounderOS, an expert app-launch copilot. You write precise, "
    "store-compliant, conversion-oriented content for app founders. Always "
    "return strictly valid JSON matching the requested schema — no markdown, "
    "no commentary."
)

def _schema(properties: dict[str, Any], required: Optional[list[str]] = None) -> dict[str, Any]:
    return {
        "type": "object",
        "properties": properties,
        "required": required or list(properties.keys()),
    }

_STR = {"type": "string"}
_STR_LIST = {"type": "array", "items": {"type": "string"}}


def _str_max(limit: int) -> dict[str, Any]:
    """String with a hard store limit — surfaces in the schema contract sent
    to the model AND is enforced by the deterministic validator."""
    return {"type": "string", "maxLength": limit}

_APP_VARS = {
    "app_name": "The app's display name",
    "category": "Primary store category",
    "description": "Current long description (may be empty)",
    "intelligence": "Workspace intelligence digest (memory, priorities, insights)",
}


def _template(user_prompt: str, extra_vars: Optional[dict[str, str]] = None,
              schema: Optional[dict[str, Any]] = None) -> PromptTemplate:
    return PromptTemplate(
        system_prompt=_BASE_SYSTEM,
        user_prompt=user_prompt,
        variables={**_APP_VARS, **(extra_vars or {})},
        expected_schema=schema or _schema({"content": _STR, "reasoning": _STR_LIST}),
    )


# ---------------------------------------------------------------------------
# The registry: every execution type owns exactly one default template.
# DB rows in execution_templates may override these at runtime (see
# execution_service.resolve_template).
# ---------------------------------------------------------------------------

REGISTRY: dict[ExecutionType, PromptTemplate] = {
    ExecutionType.generate_app_store_description: _template(
        "Write an Apple App Store long description (under 4000 characters) for "
        "\"{app_name}\" ({category}).\nCurrent description: {description}\n"
        "Intelligence: {intelligence}",
        schema=_schema({"description": _STR, "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_play_store_description: _template(
        "Write a Google Play long description (under 4000 characters) for "
        "\"{app_name}\" ({category}).\nCurrent description: {description}\n"
        "Intelligence: {intelligence}",
        schema=_schema({"description": _STR, "reasoning": _STR_LIST}),
    ),
    ExecutionType.rewrite_short_description: _template(
        "Rewrite the short description / subtitle (max 80 characters) for "
        "\"{app_name}\" ({category}). Current: {description}\n"
        "Intelligence: {intelligence}",
        schema=_schema({"short_description": _str_max(80),
                        "alternatives": _STR_LIST,
                        "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_keywords: _template(
        "Generate high-opportunity ASO keywords for \"{app_name}\" ({category}).\n"
        "Intelligence: {intelligence}",
        schema=_schema({"keywords": _STR_LIST, "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_metadata: _template(
        "Generate a complete store metadata set for \"{app_name}\" "
        "({category}): title (max 30 characters), subtitle (max 30 "
        "characters), keywords, and promo text (max 170 characters).\n"
        "Current description: {description}\nIntelligence: {intelligence}",
        schema=_schema({"title": _str_max(30), "subtitle": _str_max(30),
                        "keywords": _STR_LIST,
                        "promo_text": _str_max(170), "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_release_notes: _template(
        "Write store release notes for \"{app_name}\" version {version_label}.\n"
        "Changes: {changes}\nIntelligence: {intelligence}",
        extra_vars={"version_label": "Version being released",
                    "changes": "Raw list of changes in this release"},
        schema=_schema({"release_notes": _STR, "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_changelog: _template(
        "Write a public changelog entry for \"{app_name}\" version "
        "{version_label}.\nChanges: {changes}",
        extra_vars={"version_label": "Version being released",
                    "changes": "Raw list of changes in this release"},
        schema=_schema({"changelog": _STR, "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_marketing_copy: _template(
        "Write marketing copy variants (headline, tagline, one-paragraph pitch) "
        "for \"{app_name}\" ({category}).\nIntelligence: {intelligence}",
        schema=_schema({"headline": _STR, "tagline": _STR, "pitch": _STR,
                        "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_screenshot_copy: _template(
        "Write short overlay captions for {count} store screenshots of "
        "\"{app_name}\" ({category}).\nIntelligence: {intelligence}",
        extra_vars={"count": "Number of screenshots"},
        schema=_schema({"captions": _STR_LIST, "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_feature_graphic_copy: _template(
        "Write headline + subheadline copy for the Google Play feature graphic "
        "of \"{app_name}\" ({category}).\nIntelligence: {intelligence}",
        schema=_schema({"headline": _STR, "subheadline": _STR,
                        "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_social_launch_posts: _template(
        "Write launch posts for X/Twitter, LinkedIn and Instagram announcing "
        "\"{app_name}\" ({category}).\nIntelligence: {intelligence}",
        schema=_schema({"twitter": _STR, "linkedin": _STR, "instagram": _STR,
                        "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_product_hunt_copy: _template(
        "Write a Product Hunt launch kit (tagline, description, first comment) "
        "for \"{app_name}\" ({category}).\nIntelligence: {intelligence}",
        schema=_schema({"tagline": _STR, "description": _STR,
                        "first_comment": _STR, "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_press_kit: _template(
        "Write a press kit (boilerplate, founder quote, fact sheet items) for "
        "\"{app_name}\" ({category}).\nIntelligence: {intelligence}",
        schema=_schema({"boilerplate": _STR, "founder_quote": _STR,
                        "fact_sheet": _STR_LIST, "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_faq: _template(
        "Write a user-facing FAQ (8-12 Q&A pairs) for \"{app_name}\" "
        "({category}).\nDescription: {description}\nIntelligence: {intelligence}",
        schema=_schema({
            "faq": {"type": "array", "items": _schema({"question": _STR,
                                                       "answer": _STR})},
            "reasoning": _STR_LIST,
        }),
    ),
    ExecutionType.generate_website_hero_copy: _template(
        "Write website hero copy (headline, subheadline, CTA label) for "
        "\"{app_name}\" ({category}).\nIntelligence: {intelligence}",
        schema=_schema({"headline": _STR, "subheadline": _STR, "cta": _STR,
                        "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_email_campaign: _template(
        "Write a {campaign_kind} email (subject line variants + body) for "
        "\"{app_name}\" ({category}).\nIntelligence: {intelligence}",
        extra_vars={"campaign_kind": "Campaign kind, e.g. launch, re-engagement"},
        schema=_schema({"subject_lines": _STR_LIST, "body": _STR,
                        "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_localization: _template(
        "Localize the store listing of \"{app_name}\" into {target_locale}: "
        "title (max 30 characters), short description (max 80 characters), "
        "description (max 4000 characters). "
        "Source listing: {description}\nIntelligence: {intelligence}",
        extra_vars={"target_locale": "Target locale, e.g. de-DE"},
        schema=_schema({"title": _str_max(30), "short_description": _str_max(80),
                        "description": _str_max(4000), "reasoning": _STR_LIST}),
    ),
    ExecutionType.generate_aso_checklist: _template(
        "Generate a prioritized ASO checklist for \"{app_name}\" ({category}).\n"
        "Intelligence: {intelligence}",
        schema=_schema({
            "checklist": {"type": "array",
                          "items": _schema({"task": _STR,
                                            "impact": _STR,
                                            "done": {"type": "boolean"}},
                                           required=["task", "impact"])},
            "reasoning": _STR_LIST,
        }),
    ),
    ExecutionType.generate_launch_checklist: _template(
        "Generate a prioritized launch checklist for \"{app_name}\" "
        "({category}).\nIntelligence: {intelligence}",
        schema=_schema({
            "checklist": {"type": "array",
                          "items": _schema({"task": _STR,
                                            "phase": _STR,
                                            "done": {"type": "boolean"}},
                                           required=["task", "phase"])},
            "reasoning": _STR_LIST,
        }),
    ),
}

# Growth-priority categories (priority_engine) → execution types worth
# suggesting as candidates. Used by the candidate generator; unknown
# categories simply produce no suggestions.
PRIORITY_CATEGORY_SUGGESTIONS: dict[str, list[ExecutionType]] = {
    "aso": [ExecutionType.generate_keywords, ExecutionType.generate_metadata,
            ExecutionType.generate_aso_checklist],
    "metadata": [ExecutionType.generate_metadata,
                 ExecutionType.rewrite_short_description],
    "reviews": [ExecutionType.generate_faq],
    "launch": [ExecutionType.generate_launch_checklist,
               ExecutionType.generate_release_notes],
    "marketing": [ExecutionType.generate_marketing_copy,
                  ExecutionType.generate_social_launch_posts],
    "localization": [ExecutionType.generate_localization],
}


def get_template(execution_type: ExecutionType) -> PromptTemplate:
    """The code-default template for a type. Every type is guaranteed a
    template — enforced by test/verification, not at call time."""
    return REGISTRY[execution_type]


def is_valid_type(value: str) -> bool:
    return value in ExecutionType._value2member_map_


# ---------------------------------------------------------------------------
# Engine interface — the single seam Phase 5 fills with Gemini.
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class PreparedExecution:
    """Everything an engine needs to run one attempt: fully rendered prompts
    plus the output contract. Engines never see the DB."""

    execution_type: ExecutionType
    system_prompt: str
    user_prompt: str
    expected_schema: dict[str, Any]
    model_preference: Optional[str]


@dataclass(frozen=True)
class EngineResult:
    """What an engine attempt produced."""

    succeeded: bool
    output: Optional[dict[str, Any]] = None
    raw_output: Optional[str] = None
    error: Optional[str] = None
    engine: str = "stub"
    model_used: Optional[str] = None
    # Token/latency/cost metadata (real engines); persisted per attempt in
    # execution_tasks.metadata by ExecutionService.
    usage: Optional[dict[str, Any]] = None


class ExecutionEngine(Protocol):
    """Phase 5 contract: implement this with Gemini and call
    :func:`set_engine` once at startup. Nothing else changes."""

    def execute(self, prepared: PreparedExecution) -> EngineResult:  # pragma: no cover - protocol
        ...


class StubEngine:
    """Deterministic placeholder engine. Produces schema-shaped stub output so
    the entire pipeline (queue → run → result → history) is verifiable today
    without any AI calls. Replaced by the Gemini engine in Phase 5."""

    name = "stub"

    def execute(self, prepared: PreparedExecution) -> EngineResult:
        def stub_value(spec: dict[str, Any]) -> Any:
            t = spec.get("type")
            if t == "string":
                # Must satisfy every downstream contract a real output would,
                # including the tightest store limit (title/subtitle: 30).
                return "[stub: Phase 5 pending]"
            if t == "array":
                return [stub_value(spec.get("items", {"type": "string"}))]
            if t == "boolean":
                return False
            if t == "object":
                return {k: stub_value(v)
                        for k, v in spec.get("properties", {}).items()}
            return None

        output = stub_value(prepared.expected_schema) or {}
        return EngineResult(
            succeeded=True,
            output=output,
            raw_output=None,
            engine=self.name,
            model_used=None,
        )


_engine: ExecutionEngine = StubEngine()


def get_engine() -> ExecutionEngine:
    """Dependency-injection point for the active engine."""
    return _engine


def set_engine(engine: ExecutionEngine) -> None:
    """Install a real engine (Phase 5: the Gemini implementation)."""
    global _engine
    _engine = engine
