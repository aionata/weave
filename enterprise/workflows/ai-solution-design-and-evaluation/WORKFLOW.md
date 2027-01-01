# AI solution design and evaluation

## Trigger

Use when an automation brief includes problem, users, desired outcome, constraints, known rules, and unknowns. Do not start with missing evidence or unapproved autonomous/external actions.

## Inputs

- `brief`: synthetic or approved enterprise automation brief.
- `output-root`: approved empty directory for AI solution artifacts.

## Preconditions

Confirm required brief sections, an empty approved output directory, and explicit approval for high-impact outcomes or external writes.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_pattern_selection["pattern-selection"]
    stage_1_responsibilities_tools["responsibilities-tools"]
    stage_2_orchestration_memory["orchestration-memory"]
    stage_3_guardrails_human_approval["guardrails-human-approval"]
    stage_4_evaluation["evaluation"]
    stage_5_cost_observability["cost-observability"]
    stage_6_approve_ai_solution{"approve-ai-solution"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or not signed off: preserve evidence"]

    input --> stage_0_pattern_selection
    stage_0_pattern_selection --> stage_1_responsibilities_tools
    stage_1_responsibilities_tools --> stage_2_orchestration_memory
    stage_2_orchestration_memory --> stage_3_guardrails_human_approval
    stage_3_guardrails_human_approval --> stage_4_evaluation
    stage_4_evaluation --> stage_5_cost_observability
    stage_5_cost_observability --> stage_6_approve_ai_solution
    stage_6_approve_ai_solution -->|Accepted| output
    stage_6_approve_ai_solution -.->|Rejected or not signed off| hold
```

1. `pattern-selection`: compare deterministic workflow, rules, traditional software, LLM, agents, and hybrid patterns.
2. `responsibilities-tools`: define agent/tool responsibilities and permissions only when justified.
3. `orchestration-memory`: design state, memory, idempotency, and recovery.
4. `guardrails-human-approval`: define human escalation, security, and audit boundaries.
5. `evaluation`: compare expected and actual behavior and publish failures.
6. `cost-observability`: measure runtime, provider cost, and operational metrics.
7. `approve-ai-solution`: require named human acceptance or requested changes.

## Approval gates

Approval requires named reviewer, timestamp, automation and guardrail evidence, and evaluation/cost/production limitations. Synthetic evaluation is not production approval.

## Failure handling

- Incomplete brief: stop without inventing requirements.
- Existing artifacts: refuse overwrite and preserve content.
- Provider unavailability: use declared fallback or report unavailable without provider success claims.
- Evaluation failure: publish failures and stop release.
- Missing approval: keep the solution open.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing sign-off is left to the reviewer.

## Outputs

Return pattern decision, agent design, orchestration/memory, guardrails, evaluation, cost/observability, validation metadata, and approval decision, if one was recorded.

## Dependencies

Use agentic-solution and Core testing/review capabilities by ID and version range. Python 3 is required only for deterministic example generation; the manual procedure remains available.

## Safety

Use synthetic or approved enterprise content, protect sensitive data, refuse to overwrite artifacts, and require human approval for high-impact outcomes and external writes.

## Validation

Run the synthetic runner and acceptance tests for deterministic selection, guardrails, evaluation failure, overwrite refusal, and schema/dependency validation. Record actual provider and host versions before changing compatibility from Untested.
