# Problem to POC

## Trigger

Use when a POC brief includes problem, users, desired outcome, constraints, success criteria, and unknowns. Do not start with missing scope or unapproved production/customer integration.

## Inputs

- `brief`: synthetic or approved POC brief.
- `output-root`: approved empty directory for POC artifacts.

## Preconditions

Confirm required brief sections, an empty approved output directory, and explicit synthetic data/mock integration boundaries.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_scope["scope"]
    stage_1_success_criteria["success-criteria"]
    stage_2_architecture["architecture"]
    stage_3_scaffolding["scaffolding"]
    stage_4_synthetic_data["synthetic-data"]
    stage_5_integrations["integrations"]
    stage_6_implementation["implementation"]
    stage_7_testing["testing"]
    stage_8_evaluation["evaluation"]
    stage_9_demo_handover["demo-handover"]
    stage_10_approve_poc{"approve-poc"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or not signed off: preserve evidence"]

    input --> stage_0_scope
    stage_0_scope --> stage_1_success_criteria
    stage_1_success_criteria --> stage_2_architecture
    stage_2_architecture --> stage_3_scaffolding
    stage_3_scaffolding --> stage_4_synthetic_data
    stage_4_synthetic_data --> stage_5_integrations
    stage_5_integrations --> stage_6_implementation
    stage_6_implementation --> stage_7_testing
    stage_7_testing --> stage_8_evaluation
    stage_8_evaluation --> stage_9_demo_handover
    stage_9_demo_handover --> stage_10_approve_poc
    stage_10_approve_poc -->|Accepted| output
    stage_10_approve_poc -.->|Rejected or not signed off| hold
```

1. `scope`: define problem, exclusions, and production boundaries.
2. `success-criteria`: define measurable acceptance criteria.
3. `architecture`: choose components and integration boundaries.
4. `scaffolding`: create reproducible setup and project structure.
5. `synthetic-data`: create and label data and expected results.
6. `integrations`: distinguish real local integrations from mocked providers.
7. `implementation`: implement the bounded POC.
8. `testing`: execute tests and preserve actual results.
9. `evaluation`: compare expected and actual results and publish failures.
10. `demo-handover`: package reproducible demo and limitations.
11. `approve-poc`: require named human acceptance or requested changes.

## Approval gates

Approval requires named reviewer, timestamp, actual tests, expected-result comparison, mocked integration labels, and production limitations. POC success is not production approval.

## Failure handling

- Incomplete brief: stop without inventing scope.
- Existing artifacts: refuse overwrite and preserve content.
- Missing provider: use declared mock and label provider behavior unverified.
- Test/evaluation failure: publish failures and stop success claims.
- Missing approval: keep the POC open.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing sign-off is left to the reviewer.

## Outputs

Return scope, success criteria, architecture, implementation, test report, evaluation, demo/handover, validation metadata, and approval decision, if one was recorded.

## Dependencies

Use POC and Core testing/review capabilities by ID and version range. Python 3 is required only for deterministic example generation and tests; the manual procedure remains available.

## Safety

Use synthetic or approved data, label mocked integrations, protect customer information, refuse to overwrite artifacts, and never infer production readiness from POC success.

## Validation

Run the POC template and workflow acceptance tests for implementation, integration labels, evaluation, incomplete briefs, overwrite refusal, and schema/dependency validation. Record actual provider and host versions before changing compatibility from Untested.
