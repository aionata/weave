# poc-to-production

## Trigger

Use for a complete synthetic or approved `poc` input. Stop rather than inventing missing claims.

## Inputs

- `poc`: source document and evidence.
- `output-root`: empty approved artifact directory.

## Preconditions

Validate input, evidence labels, and output ownership. POC success is not production readiness.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_gap_analysis["gap-analysis"]
    stage_1_security_scalability["security-scalability"]
    stage_2_resilience_deployment["resilience-deployment"]
    stage_3_observability_rollback["observability-rollback"]
    stage_4_runbook["runbook"]
    stage_5_handover["handover"]
    stage_6_human_approval{"human-approval"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or pending: preserve evidence"]

    input --> stage_0_gap_analysis
    stage_0_gap_analysis --> stage_1_security_scalability
    stage_1_security_scalability --> stage_2_resilience_deployment
    stage_2_resilience_deployment --> stage_3_observability_rollback
    stage_3_observability_rollback --> stage_4_runbook
    stage_4_runbook --> stage_5_handover
    stage_5_handover --> stage_6_human_approval
    stage_6_human_approval -->|Accepted| output
    stage_6_human_approval -.->|Rejected or pending| hold
```

1. `gap-analysis`: produce `01-gap-analysis.json`.
2. `security-scalability`: produce `02-security-scalability.json`.
3. `resilience-deployment`: produce `03-resilience-deployment.json`.
4. `observability-rollback`: produce `04-observability-rollback.json`.
5. `runbook`: produce `05-runbook.md`.
6. `handover`: produce `06-handover.json`.
7. `human-approval`: record pending human review.

## Approval gates

Named human reviewers must accept claims and open gates. Approval is never inferred from generated files.

## Failure handling

Publish failed or missing evidence, stop success claims, and preserve existing output.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing approval remains pending.

## Outputs

Produce 01-gap-analysis.json, 02-security-scalability.json, 03-resilience-deployment.json, 04-observability-rollback.json, 05-runbook.md, 06-handover.json, 07-approval.md, validation.json with status TRANSITION_PLAN_COMPLETE_AWAITING_APPROVAL.

## Dependencies

Use declared Enterprise skills by stable ID and Python 3 for the synthetic runner.

## Safety

No external writes, certification, deployment, or production approval occur in this example.

## Validation

Run workflow acceptance tests for evidence, open gates, overwrite protection, and pending approval. Host compatibility remains Untested.
