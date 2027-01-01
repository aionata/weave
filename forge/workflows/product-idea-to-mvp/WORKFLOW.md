# Product idea to MVP

## Trigger

Use when a hypothetical startup idea includes concept, problem, target users, desired outcome, constraints, and open questions. Do not start with missing evidence or unreviewed external effects.

## Inputs

- `idea`: concept and constraints for a hypothetical startup.
- `output-root`: approved empty directory for MVP artifacts.

## Preconditions

Confirm required idea sections, an empty approved output directory, and separate approval for implementation or external launch.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_problem_validation["problem-validation"]
    stage_1_user_research["user-research"]
    stage_2_product_requirements["product-requirements"]
    stage_3_mvp_scope["mvp-scope"]
    stage_4_architecture["architecture"]
    stage_5_development["development"]
    stage_6_testing["testing"]
    stage_7_release["release"]
    stage_8_analytics["analytics"]
    stage_9_approve_mvp{"approve-mvp"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or not signed off: preserve evidence"]

    input --> stage_0_problem_validation
    stage_0_problem_validation --> stage_1_user_research
    stage_1_user_research --> stage_2_product_requirements
    stage_2_product_requirements --> stage_3_mvp_scope
    stage_3_mvp_scope --> stage_4_architecture
    stage_4_architecture --> stage_5_development
    stage_5_development --> stage_6_testing
    stage_6_testing --> stage_7_release
    stage_7_release --> stage_8_analytics
    stage_8_analytics --> stage_9_approve_mvp
    stage_9_approve_mvp -->|Accepted| output
    stage_9_approve_mvp -.->|Rejected or not signed off| hold
```

1. `problem-validation`: frame problem hypotheses and validation plan.
2. `user-research`: define personas and journeys with research status.
3. `product-requirements`: write PRD and testable acceptance criteria.
4. `mvp-scope`: prioritize must/should/could/not-now.
5. `architecture`: choose architecture, APIs, data models, and AI feasibility.
6. `development`: implement through red-green-refactor when separately approved.
7. `testing`: review and run quality checks with actual evidence.
8. `release`: define release slices and rollback without launching.
9. `analytics`: define events and evaluation questions without invented baselines.
10. `approve-mvp`: require named human acceptance or requested changes.

## Approval gates

Approval requires named reviewer, timestamp, problem and MVP evidence, and test/release/analytics limitations. Silence or planning artifacts are not approval or product-market fit.

## Failure handling

- Incomplete idea: stop without inventing requirements.
- Existing artifacts: refuse overwrite and preserve content.
- Missing integration: mark implementation/deployment unexecuted rather than simulating delivery.
- Failed validation or approval: preserve evidence and keep the MVP open.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing sign-off is left to the reviewer.

## Outputs

Return problem validation, user research, PRD, MVP scope, architecture, delivery plan, release plan, analytics plan, validation metadata, and approval decision, if one was recorded.

## Dependencies

Use the four product capabilities and Core TDD/review/QA capabilities by ID and version range. Python 3 is required only for deterministic example generation; the manual procedure remains available.

## Safety

Use hypothetical or approved product content, avoid real user/customer data, refuse to overwrite artifacts, and make no unapproved external commitments. Production implementation and launch require explicit approval.

## Validation

Run the synthetic runner and acceptance tests for all stages, incomplete ideas, overwrite refusal, and schema/dependency validation. Record actual host versions before changing compatibility from Untested.
