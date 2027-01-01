# Client brief to production delivery

## Trigger

Use when a client brief includes users, problem, desired outcome, constraints, and unknowns. Do not start with an incomplete brief or unreviewed destructive/external effects.

## Inputs

- `brief`: client brief with required discovery sections.
- `output-root`: approved empty directory for workflow artifacts.

## Preconditions

Confirm required brief sections, an empty approved output directory, and explicit approval for any production implementation or external write.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_brief_analysis["brief-analysis"]
    stage_1_clarify_requirements["clarify-requirements"]
    stage_2_estimate_scope["estimate-scope"]
    stage_3_design_architecture["design-architecture"]
    stage_4_scaffold_project["scaffold-project"]
    stage_5_plan_implementation["plan-implementation"]
    stage_6_implement_tdd["implement-tdd"]
    stage_7_review_and_validate["review-and-validate"]
    stage_8_plan_deployment["plan-deployment"]
    stage_9_handover_client["handover-client"]
    stage_10_approve_handover{"approve-handover"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or not signed off: preserve evidence"]

    input --> stage_0_brief_analysis
    stage_0_brief_analysis --> stage_1_clarify_requirements
    stage_1_clarify_requirements --> stage_2_estimate_scope
    stage_2_estimate_scope --> stage_3_design_architecture
    stage_3_design_architecture --> stage_4_scaffold_project
    stage_4_scaffold_project --> stage_5_plan_implementation
    stage_5_plan_implementation --> stage_6_implement_tdd
    stage_6_implement_tdd --> stage_7_review_and_validate
    stage_7_review_and_validate --> stage_8_plan_deployment
    stage_8_plan_deployment --> stage_9_handover_client
    stage_9_handover_client --> stage_10_approve_handover
    stage_10_approve_handover -->|Accepted| output
    stage_10_approve_handover -.->|Rejected or not signed off| hold
```

1. `brief-analysis`: separate facts, assumptions, and unknowns.
2. `clarify-requirements`: prioritize open questions and defer unsupported commitments.
3. `estimate-scope`: define requirements, relative complexity, and exclusions without date/cost promises.
4. `design-architecture`: choose and justify the simplest suitable architecture.
5. `scaffold-project`: define project structure and existing-convention test commands.
6. `plan-implementation`: sequence red-green-refactor work.
7. `implement-tdd`: produce intended failing tests and minimum implementations when separately approved.
8. `review-and-validate`: review and run quality checks with actual evidence.
9. `plan-deployment`: define deployment artifact, rollback, and verification without executing deployment.
10. `handover-client`: package setup, demo, decisions, limitations, and support boundaries.
11. `approve-handover`: require named human acceptance or requested changes.

## Approval gates

Approval requires the named reviewer, decision timestamp, requirements and open decisions, and actual validation/deployment evidence. Silence or planning artifacts are not approval.

## Failure handling

- Incomplete brief: stop without inventing requirements.
- Existing artifacts: refuse overwrite and preserve content.
- Missing integration: mark implementation/deployment unexecuted rather than simulating delivery.
- Failed validation or approval: preserve evidence and keep the handover open.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing sign-off is left to the reviewer.

## Outputs

Return discovery, requirements, estimate, architecture, delivery plan, handover package, validation metadata, and approval decision, if one was recorded.

## Dependencies

Use the four consulting capabilities and Core TDD/review/QA capabilities by ID and version range. Python 3 is required only for deterministic sample generation; the manual procedure remains available.

## Safety

Use synthetic or approved client content, protect confidential information, refuse to overwrite artifacts, and make no unapproved external commitments. Production implementation and external writes require explicit approval.

## Validation

Run the synthetic runner and acceptance tests for all stages, incomplete briefs, overwrite refusal, and dependency/schema validation. Record actual host versions before changing compatibility from Untested.
