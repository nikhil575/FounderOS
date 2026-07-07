"""Deterministic validation of AI outputs (Phase 5).

Every generation output must pass here before a workflow may continue. All
checks are pure functions of the output + the execution registry's own
``expected_schema`` — no AI validates AI.

Checks:
- schema conformance (required keys, types, recursive)
- empty outputs (blank strings, empty arrays/objects)
- store character limits (per execution type field)
- duplicate detection in string arrays (case-insensitive)
- unresolved template variables leaking into content ("{app_name}" etc.)
"""

import re
from dataclasses import dataclass, field
from typing import Any, Optional

from .execution_registry import REGISTRY, ExecutionType

# Store-imposed character limits per execution type and output field.
# Sources: App Store Connect (title/subtitle 30, promo 170, description 4000),
# Google Play (title 30, short description 80, description 4000).
CHAR_LIMITS: dict[ExecutionType, dict[str, int]] = {
    ExecutionType.generate_app_store_description: {"description": 4000},
    ExecutionType.generate_play_store_description: {"description": 4000},
    ExecutionType.rewrite_short_description: {"short_description": 80},
    ExecutionType.generate_metadata: {
        "title": 30, "subtitle": 30, "promo_text": 170,
    },
    ExecutionType.generate_localization: {
        "title": 30, "short_description": 80, "description": 4000,
    },
}

_PLACEHOLDER_RE = re.compile(r"\{[a-z_][a-z0-9_]*\}")


@dataclass
class ValidationReport:
    """Outcome of validating one generation output."""

    execution_type: str
    valid: bool = True
    issues: list[str] = field(default_factory=list)

    def fail(self, issue: str) -> None:
        self.valid = False
        self.issues.append(issue)

    def as_dict(self) -> dict[str, Any]:
        return {
            "execution_type": self.execution_type,
            "valid": self.valid,
            "issues": self.issues,
        }


def _check_schema(value: Any, spec: dict[str, Any], path: str,
                  report: ValidationReport) -> None:
    """Minimal recursive JSON-schema check: required keys + types."""
    expected = spec.get("type")
    if expected == "object":
        if not isinstance(value, dict):
            report.fail(f"{path}: expected object, got {type(value).__name__}")
            return
        for key in spec.get("required", []):
            if key not in value:
                report.fail(f"{path}: missing required field '{key}'")
        for key, subspec in spec.get("properties", {}).items():
            if key in value:
                _check_schema(value[key], subspec, f"{path}.{key}", report)
    elif expected == "array":
        if not isinstance(value, list):
            report.fail(f"{path}: expected array, got {type(value).__name__}")
            return
        for i, item in enumerate(value):
            _check_schema(item, spec.get("items", {}), f"{path}[{i}]", report)
    elif expected == "string":
        if not isinstance(value, str):
            report.fail(f"{path}: expected string, got {type(value).__name__}")
        else:
            max_length = spec.get("maxLength")
            if isinstance(max_length, int) and len(value) > max_length:
                report.fail(
                    f"{path}: {len(value)} characters exceeds maxLength {max_length}"
                )
    elif expected == "boolean":
        if not isinstance(value, bool):
            report.fail(f"{path}: expected boolean, got {type(value).__name__}")


def _check_empties(value: Any, path: str, report: ValidationReport) -> None:
    if isinstance(value, str):
        if not value.strip():
            report.fail(f"{path}: empty string")
    elif isinstance(value, list):
        if not value:
            report.fail(f"{path}: empty array")
        for i, item in enumerate(value):
            _check_empties(item, f"{path}[{i}]", report)
    elif isinstance(value, dict):
        if not value:
            report.fail(f"{path}: empty object")
        for key, sub in value.items():
            _check_empties(sub, f"{path}.{key}", report)


def _check_char_limits(output: dict[str, Any], etype: ExecutionType,
                       report: ValidationReport) -> None:
    for fieldname, limit in CHAR_LIMITS.get(etype, {}).items():
        value = output.get(fieldname)
        if isinstance(value, str) and len(value) > limit:
            report.fail(
                f"{fieldname}: {len(value)} characters exceeds the "
                f"store limit of {limit}"
            )


def _check_duplicates(value: Any, path: str, report: ValidationReport) -> None:
    if isinstance(value, list) and all(isinstance(v, str) for v in value):
        seen: set[str] = set()
        for item in value:
            key = item.strip().lower()
            if key and key in seen:
                report.fail(f"{path}: duplicate entry '{item}'")
            seen.add(key)
    elif isinstance(value, dict):
        for key, sub in value.items():
            _check_duplicates(sub, f"{path}.{key}", report)


def _check_unresolved_placeholders(value: Any, path: str,
                                   report: ValidationReport) -> None:
    if isinstance(value, str):
        leaked = _PLACEHOLDER_RE.findall(value)
        if leaked:
            report.fail(f"{path}: unresolved template variables {sorted(set(leaked))}")
    elif isinstance(value, list):
        for i, item in enumerate(value):
            _check_unresolved_placeholders(item, f"{path}[{i}]", report)
    elif isinstance(value, dict):
        for key, sub in value.items():
            _check_unresolved_placeholders(sub, f"{path}.{key}", report)


def validate_output(execution_type: str,
                    output: Optional[dict[str, Any]]) -> ValidationReport:
    """Validate one execution output against its registered contract.

    Returns a report; ``report.valid`` gates workflow continuation — the
    workflow engine fails the validation node when any output is invalid.
    """
    report = ValidationReport(execution_type=execution_type)
    if not output:
        report.fail("$: output is missing or empty")
        return report

    etype = ExecutionType(execution_type)
    _check_schema(output, REGISTRY[etype].expected_schema, "$", report)
    _check_empties(output, "$", report)
    _check_char_limits(output, etype, report)
    _check_duplicates(output, "$", report)
    _check_unresolved_placeholders(output, "$", report)
    return report
