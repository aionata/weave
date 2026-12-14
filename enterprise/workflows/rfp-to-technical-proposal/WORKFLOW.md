# rfp-to-technical-proposal

## Trigger

Use for a complete synthetic or approved `rfp` input. Stop rather than inventing missing claims.

## Inputs

- `rfp`: source document and evidence.
- `output-root`: empty approved artifact directory.

## Preconditions

Validate input, evidence labels, and output ownership. POC success is not production readiness.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_requirements["requirements"]
    stage_1_compliance["compliance"]
    stage_2_architecture["architecture"]
    stage_3_estimation["estimation"]
    stage_4_vendor_comparison["vendor-comparison"]
    stage_5_demo_objections["demo-objections"]
    stage_6_technical_proposal["technical-proposal"]
    stage_7_human_approval{"human-approval"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or pending: preserve evidence"]

    input --> stage_0_requirements
    stage_0_requirements --> stage_1_compliance
    stage_1_compliance --> stage_2_architecture
    stage_2_architecture --> stage_3_estimation
    stage_3_estimation --> stage_4_vendor_comparison
    stage_4_vendor_comparison --> stage_5_demo_objections
    stage_5_demo_objections --> stage_6_technical_proposal
    stage_6_technical_proposal --> stage_7_human_approval
    stage_7_human_approval -->|Accepted| output
    stage_7_human_approval -.->|Rejected or pending| hold
```

1. `requirements`: produce `01-requirements.json`.
2. `compliance`: produce `02-compliance-matrix.json`.
3. `architecture`: produce `03-architecture.md`.
4. `estimation`: produce `04-estimation.json`.
5. `vendor-comparison`: produce `05-vendor-comparison.json`.
6. `demo-objections`: produce `06-demo-objections.md`.
7. `technical-proposal`: produce `07-technical-proposal.md`.
8. `human-approval`: record pending human review.

## Approval gates

Named human reviewers must accept claims and open gates. Approval is never inferred from generated files.

## Failure handling

Publish failed or missing evidence, stop success claims, and preserve existing output.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing approval remains pending.

## Outputs

Produce 01-requirements.json, 02-compliance-matrix.json, 03-architecture.md, 04-estimation.json, 05-vendor-comparison.json, 06-demo-objections.md, 07-technical-proposal.md, 08-approval.md, validation.json with status PROPOSAL_DRAFT_AWAITING_APPROVAL.

## Dependencies

Use declared Enterprise skills by stable ID and Python 3 for the synthetic runner.

## Safety

No external writes, certification, deployment, or production approval occur in this example.

## Validation

Run workflow acceptance tests for evidence, open gates, overwrite protection, and pending approval. Host compatibility remains Untested.
