"""Workflow type + definition registry (Phase 5).

Declares WHAT workflows exist and which nodes compose them. Prompts are NOT
defined here — generation nodes name an :class:`~.execution_registry.ExecutionType`
and the execution registry owns every prompt (single source of truth).

Realism contract: node sequences only contain actions FounderOS can genuinely
perform — reading its own data, generating content through the execution
engine, validating deterministically, and packaging results for founder
approval. There is no "publish" node type, because neither App Store Connect
write access nor Google Play publishing is implemented. Every workflow's last
automated act is preparing an approval package.
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Optional

from ..models.workflow import WorkflowNodeType
from .execution_registry import ExecutionType


class WorkflowType(str, Enum):
    """Every orchestratable workflow. Values are the wire format used in
    ``workflow_instances.workflow_type`` and the public API."""

    launch_optimization = "launch_optimization"
    store_listing_improvement = "store_listing_improvement"
    review_response_batch = "review_response_batch"
    competitor_response = "competitor_response"
    metadata_refresh = "metadata_refresh"
    release_preparation = "release_preparation"
    marketing_preparation = "marketing_preparation"


@dataclass(frozen=True)
class NodeSpec:
    """One reusable node in a workflow definition.

    ``config`` is node-type specific:
    - generation: ``{"execution_type": "<ExecutionType value>"}``
    - decision:   ``{"selects": [execution types the decision may keep]}``
    - others:     free-form knobs
    """

    name: str
    node_type: WorkflowNodeType
    config: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class WorkflowDefinition:
    workflow_type: WorkflowType
    name: str
    description: str
    nodes: tuple[NodeSpec, ...]
    version: int = 1

    def generation_types(self) -> list[ExecutionType]:
        return [
            ExecutionType(node.config["execution_type"])
            for node in self.nodes
            if node.node_type == WorkflowNodeType.generation
        ]


def _gen(execution_type: ExecutionType, extra: Optional[dict[str, Any]] = None) -> NodeSpec:
    return NodeSpec(
        name=f"generate:{execution_type.value}",
        node_type=WorkflowNodeType.generation,
        config={"execution_type": execution_type.value, **(extra or {})},
    )


_READ_WORKSPACE = NodeSpec(
    name="read_workspace_intelligence",
    node_type=WorkflowNodeType.analysis,
    config={"sources": ["ai_memory", "growth_priorities", "growth_insights"]},
)
_SELECT_TARGETS = NodeSpec(
    name="select_generation_targets",
    node_type=WorkflowNodeType.decision,
    config={"source": "growth_priorities"},
)
_VALIDATE = NodeSpec(
    name="validate_generated_outputs",
    node_type=WorkflowNodeType.validation,
    config={},
)
_SCORE = NodeSpec(
    name="score_output_quality",
    node_type=WorkflowNodeType.scoring,
    config={},
)
_APPROVAL = NodeSpec(
    name="prepare_approval_package",
    node_type=WorkflowNodeType.approval,
    config={},
)
_NOTIFY = NodeSpec(
    name="record_founder_notification",
    node_type=WorkflowNodeType.notification,
    # In-app history event only — FounderOS has no email/push channel and
    # does not pretend to.
    config={"channel": "in_app_history"},
)
_WAIT = NodeSpec(
    name="wait_for_founder_decision",
    node_type=WorkflowNodeType.wait,
    config={"resumes_via": ["approve", "reject"]},
)


def _definition(
    wtype: WorkflowType,
    name: str,
    description: str,
    generations: tuple[NodeSpec, ...],
    *,
    with_decision: bool = True,
) -> WorkflowDefinition:
    """Standard pipeline: analysis → (decision) → generations → validation →
    scoring → approval → notification → wait."""
    head: tuple[NodeSpec, ...] = (_READ_WORKSPACE,)
    if with_decision:
        head += (_SELECT_TARGETS,)
    return WorkflowDefinition(
        workflow_type=wtype,
        name=name,
        description=description,
        nodes=head + generations + (_VALIDATE, _SCORE, _APPROVAL, _NOTIFY, _WAIT),
    )


WORKFLOW_REGISTRY: dict[WorkflowType, WorkflowDefinition] = {
    WorkflowType.launch_optimization: _definition(
        WorkflowType.launch_optimization,
        "Launch Optimization",
        "After a launch analysis: regenerate the listing essentials the "
        "priorities point at, validate them, and package for approval.",
        (
            _gen(ExecutionType.generate_metadata),
            _gen(ExecutionType.generate_keywords),
            _gen(ExecutionType.generate_aso_checklist),
        ),
    ),
    WorkflowType.store_listing_improvement: _definition(
        WorkflowType.store_listing_improvement,
        "Store Listing Improvement",
        "Rewrite the store listing copy (long + short description) grounded "
        "in workspace intelligence.",
        (
            _gen(ExecutionType.generate_app_store_description),
            _gen(ExecutionType.generate_play_store_description),
            _gen(ExecutionType.rewrite_short_description),
        ),
    ),
    WorkflowType.review_response_batch: _definition(
        WorkflowType.review_response_batch,
        "Review Response Batch",
        "Turn review intelligence into an FAQ update proposal. (Individual "
        "review replies stay in the Action Engine; posting replies to stores "
        "is not automated.)",
        (_gen(ExecutionType.generate_faq),),
        with_decision=False,
    ),
    WorkflowType.competitor_response: _definition(
        WorkflowType.competitor_response,
        "Competitor Response",
        "Respond to competitor movements with refreshed keywords and "
        "positioning copy.",
        (
            _gen(ExecutionType.generate_keywords),
            _gen(ExecutionType.generate_marketing_copy),
        ),
    ),
    WorkflowType.metadata_refresh: _definition(
        WorkflowType.metadata_refresh,
        "Metadata Refresh",
        "Regenerate title/subtitle/keywords/promo text as one reviewable set.",
        (
            _gen(ExecutionType.generate_metadata),
            _gen(ExecutionType.rewrite_short_description),
        ),
    ),
    WorkflowType.release_preparation: _definition(
        WorkflowType.release_preparation,
        "Release Preparation",
        "Prepare release notes, changelog and a launch checklist for an "
        "upcoming version. Requires version_label and changes in the "
        "workflow context.",
        (
            _gen(ExecutionType.generate_release_notes),
            _gen(ExecutionType.generate_changelog),
            _gen(ExecutionType.generate_launch_checklist),
        ),
        with_decision=False,
    ),
    WorkflowType.marketing_preparation: _definition(
        WorkflowType.marketing_preparation,
        "Marketing Preparation",
        "Draft the launch marketing kit: social posts, Product Hunt copy and "
        "website hero copy.",
        (
            _gen(ExecutionType.generate_social_launch_posts),
            _gen(ExecutionType.generate_product_hunt_copy),
            _gen(ExecutionType.generate_website_hero_copy),
        ),
        with_decision=False,
    ),
}


def get_definition(workflow_type: WorkflowType) -> WorkflowDefinition:
    return WORKFLOW_REGISTRY[workflow_type]


def is_valid_workflow_type(value: str) -> bool:
    return value in WorkflowType._value2member_map_


def definition_to_json(definition: WorkflowDefinition) -> dict[str, Any]:
    """Serialize a definition the way workflow_templates.definition stores it."""
    return {
        "nodes": [
            {
                "name": n.name,
                "node_type": n.node_type.value,
                "config": n.config,
            }
            for n in definition.nodes
        ],
    }


def definition_from_json(
    workflow_type: WorkflowType, name: str, description: str,
    payload: dict[str, Any], version: int,
) -> WorkflowDefinition:
    """Inverse of :func:`definition_to_json`, used for DB template overrides."""
    return WorkflowDefinition(
        workflow_type=workflow_type,
        name=name,
        description=description,
        version=version,
        nodes=tuple(
            NodeSpec(
                name=str(n["name"]),
                node_type=WorkflowNodeType(n["node_type"]),
                config=dict(n.get("config", {})),
            )
            for n in payload.get("nodes", [])
        ),
    )
