# Solution evaluation

## Trigger

Use when a candidate includes dataset, thresholds, reliability, security, and business assumptions. Do not start with missing evidence or request production certification from synthetic tests.

## Inputs

- `candidate`: synthetic or approved solution candidate.
- `output-root`: approved empty directory for evaluation artifacts.

## Preconditions

Confirm required candidate sections, an empty approved output directory, and explicit measured/estimated evidence labels.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_dataset_thresholds["dataset-thresholds"]
    stage_1_functional_reliability["functional-reliability"]
    stage_2_security_auditability["security-auditability"]
    stage_3_cost_outcomes["cost-outcomes"]
    stage_4_business_value["business-value"]
    stage_5_evaluation_report["evaluation-report"]
    stage_6_approve_evaluation{"approve-evaluation"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or not signed off: preserve evidence"]

    input --> stage_0_dataset_thresholds
    stage_0_dataset_thresholds --> stage_1_functional_reliability
    stage_1_functional_reliability --> stage_2_security_auditability
    stage_2_security_auditability --> stage_3_cost_outcomes
    stage_3_cost_outcomes --> stage_4_business_value
    stage_4_business_value --> stage_5_evaluation_report
    stage_5_evaluation_report --> stage_6_approve_evaluation
    stage_6_approve_evaluation -->|Accepted| output
    stage_6_approve_evaluation -.->|Rejected or not signed off| hold
```

1. `dataset-thresholds`: define repeatable cases and acceptance thresholds.
2. `functional-reliability`: measure correctness, latency, throughput, and failures.
3. `security-auditability`: check authentication, redaction, audit, and human escalation.
4. `cost-outcomes`: measure local cost and disclose unmeasured outcomes.
5. `business-value`: calculate TCO, estimated savings, and build-versus-buy recommendation.
6. `evaluation-report`: present measured evidence, estimated inputs, failures, and recommendations.
7. `approve-evaluation`: require named human acceptance or requested changes.

## Approval gates

Approval requires named reviewer, timestamp, measured execution and failed thresholds, estimated business inputs, and production limitations. Synthetic evaluation is not production certification.

## Failure handling

- Incomplete candidate: stop without inventing evidence.
- Existing artifacts: refuse overwrite and preserve content.
- Failed evaluation: publish failures and stop success claims.
- Missing approval: keep the evaluation open.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing sign-off is left to the reviewer.

## Outputs

Return dataset, functional/reliability, security/auditability, cost/outcomes, business value, evaluation report, validation metadata, and approval decision, if one was recorded.

## Dependencies

Use evaluation/business-value and Core testing/review capabilities by ID and version range. Python 3 is required only for deterministic example generation and tests.

## Safety

Use synthetic or approved data, protect customer information, refuse to overwrite artifacts, and distinguish measured results from estimates and production certification.

## Validation

Run the synthetic runner and acceptance tests for measured results, evaluation failure, estimated TCO, incomplete candidates, overwrite refusal, and schema/dependency validation. Record actual provider and host versions before changing compatibility from Untested.
