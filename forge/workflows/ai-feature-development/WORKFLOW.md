# AI feature development

## Trigger

Use when an AI feature has documents, evaluation cases, and explicit provider constraints. Do not start with missing knowledge or unapproved provider execution.

## Inputs

- `idea`: concept, users, problem, outcome, constraints, and evaluation dataset.
- `output-root`: approved empty directory for AI feature artifacts.

## Preconditions

Confirm required idea sections, knowledge documents, expected answers/citations, and an empty approved output directory.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_feasibility["feasibility"]
    stage_1_architecture["architecture"]
    stage_2_api_data_design["api-data-design"]
    stage_3_implement_feature["implement-feature"]
    stage_4_evaluate_ai["evaluate-ai"]
    stage_5_optimize_cost_latency["optimize-cost-latency"]
    stage_6_release["release"]
    stage_7_approve_ai_feature{"approve-ai-feature"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or not signed off: preserve evidence"]

    input --> stage_0_feasibility
    stage_0_feasibility --> stage_1_architecture
    stage_1_architecture --> stage_2_api_data_design
    stage_2_api_data_design --> stage_3_implement_feature
    stage_3_implement_feature --> stage_4_evaluate_ai
    stage_4_evaluate_ai --> stage_5_optimize_cost_latency
    stage_5_optimize_cost_latency --> stage_6_release
    stage_6_release --> stage_7_approve_ai_feature
    stage_7_approve_ai_feature -->|Accepted| output
    stage_7_approve_ai_feature -.->|Rejected or not signed off| hold
```

1. `feasibility`: select deterministic workflow, rules, LLM assistance, or agents with justification.
2. `architecture`: define components, provider boundaries, and open decisions.
3. `api-data-design`: define documents, operations, invariants, and failure behavior.
4. `implement-feature`: implement provider/tool contracts and grounded output.
5. `evaluate-ai`: compare expected answers and citations and publish failures.
6. `optimize-cost-latency`: measure runtime, provider cost, and token estimates.
7. `release`: define release and rollback without executing production deployment.
8. `approve-ai-feature`: require named human acceptance or requested changes.

## Approval gates

Approval requires named reviewer, timestamp, retrieval/citation evidence, and cost/latency/provider limitations. Synthetic evaluation is not production approval.

## Failure handling

- Missing knowledge or evaluation data: stop without fabricating answers.
- Existing artifacts: refuse overwrite and preserve content.
- Provider unavailability: use declared fallback or report unavailable without provider success claims.
- Evaluation failure: publish failures and stop release.
- Missing approval: keep the feature open.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing sign-off is left to the reviewer.

## Outputs

Return feasibility, architecture, API/data design, implementation, evaluation, cost/latency, release plan, validation metadata, and approval decision, if one was recorded.

## Dependencies

Use full-stack and AI capabilities plus Core TDD/review capabilities by ID and version range. Python 3 is required only for deterministic example generation; the manual procedure remains available.

## Safety

Use synthetic or approved content, protect credentials and customer data, refuse to overwrite artifacts, and never fabricate provider execution or external writes.

## Validation

Run the synthetic RAG runner and acceptance tests for citations, unknowns, evaluation failure, overwrite refusal, and schema/dependency validation. Record actual provider and host versions before changing compatibility from Untested.
