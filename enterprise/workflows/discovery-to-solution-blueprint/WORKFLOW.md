# Discovery to solution blueprint

## Trigger

Use when an enterprise brief includes summary, stakeholders, current state, problem, desired outcome, constraints, and unknowns. Do not start with missing evidence or unapproved production changes.

## Inputs

- `brief`: synthetic or approved enterprise discovery brief.
- `output-root`: approved empty directory for solution artifacts.

## Preconditions

Confirm required brief sections, an empty approved output directory, and separate approval for implementation or external changes.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_problem_framing["problem-framing"]
    stage_1_stakeholder_analysis["stakeholder-analysis"]
    stage_2_current_state_assessment["current-state-assessment"]
    stage_3_process_mapping["process-mapping"]
    stage_4_requirements_nfr["requirements-nfr"]
    stage_5_feasibility_automation["feasibility-automation"]
    stage_6_solution_architecture["solution-architecture"]
    stage_7_adr_tradeoffs["adr-tradeoffs"]
    stage_8_approve_blueprint{"approve-blueprint"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or not signed off: preserve evidence"]

    input --> stage_0_problem_framing
    stage_0_problem_framing --> stage_1_stakeholder_analysis
    stage_1_stakeholder_analysis --> stage_2_current_state_assessment
    stage_2_current_state_assessment --> stage_3_process_mapping
    stage_3_process_mapping --> stage_4_requirements_nfr
    stage_4_requirements_nfr --> stage_5_feasibility_automation
    stage_5_feasibility_automation --> stage_6_solution_architecture
    stage_6_solution_architecture --> stage_7_adr_tradeoffs
    stage_7_adr_tradeoffs --> stage_8_approve_blueprint
    stage_8_approve_blueprint -->|Accepted| output
    stage_8_approve_blueprint -.->|Rejected or not signed off| hold
```

1. `problem-framing`: define problem, outcome, and evidence gaps.
2. `stakeholder-analysis`: map responsibilities and approval gates.
3. `current-state-assessment`: separate current facts, constraints, and unknowns.
4. `process-mapping`: map current/future processes with controls and failures.
5. `requirements-nfr`: define traceable functional and non-functional requirements.
6. `feasibility-automation`: justify automation pattern and document feasibility boundaries.
7. `solution-architecture`: design context, HLD/LLD, APIs/events, security, and deployment.
8. `adr-tradeoffs`: record decision, alternatives, tradeoffs, and open ownership.
9. `approve-blueprint`: require named stakeholder approval or requested changes.

## Approval gates

Approval requires named operations, IT, security, and support reviewers plus facts, assumptions, unknowns, ADRs, and production/implementation boundaries. Planning is not approval.

## Failure handling

- Incomplete brief: stop without inventing customer facts.
- Existing artifacts: refuse overwrite and preserve content.
- Missing integration: mark implementation/deployment unexecuted rather than simulating delivery.
- Failed approval: preserve evidence and keep the blueprint open.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing sign-off is left to the reviewer.

## Outputs

Return problem framing, stakeholders, current state, process map, requirements, feasibility, solution blueprint, ADR, validation metadata, and approval decision, if one was recorded.

## Dependencies

Use discovery/architecture and Core context/design/testing capabilities by ID and version range. Python 3 is required only for deterministic example generation; the manual procedure remains available.

## Safety

Use synthetic or approved customer content, protect confidential information, refuse to overwrite artifacts, and never invent customer infrastructure, capabilities, or metrics.

## Validation

Run the synthetic runner and acceptance tests for all stages, incomplete briefs, overwrite refusal, and schema/dependency validation. Record actual host versions before changing compatibility from Untested.
