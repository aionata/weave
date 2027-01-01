# API to reusable connector

## Trigger

Use when an API specification includes provider, base URL, authentication, operations, mappings, webhook, and GraphQL contracts. Do not start with missing contracts or unapproved live writes.

## Inputs

- `spec`: synthetic or approved API specification.
- `output-root`: approved empty directory for connector artifacts.

## Preconditions

Confirm required API contracts, an empty approved output directory, and that no live provider call is required for acceptance.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated input"])
    stage_0_api_discovery["api-discovery"]
    stage_1_contract_auth["contract-auth"]
    stage_2_data_mapping["data-mapping"]
    stage_3_connector_implementation["connector-implementation"]
    stage_4_retries_rate_limits["retries-rate-limits"]
    stage_5_contract_tests["contract-tests"]
    stage_6_handover["handover"]
    stage_7_approve_connector{"approve-connector"}
    output(["Durable artifacts"])
    hold["Failed gate / rejected or not signed off: preserve evidence"]

    input --> stage_0_api_discovery
    stage_0_api_discovery --> stage_1_contract_auth
    stage_1_contract_auth --> stage_2_data_mapping
    stage_2_data_mapping --> stage_3_connector_implementation
    stage_3_connector_implementation --> stage_4_retries_rate_limits
    stage_4_retries_rate_limits --> stage_5_contract_tests
    stage_5_contract_tests --> stage_6_handover
    stage_6_handover --> stage_7_approve_connector
    stage_7_approve_connector -->|Accepted| output
    stage_7_approve_connector -.->|Rejected or not signed off| hold
```

1. `api-discovery`: document provider operations and idempotency.
2. `contract-auth`: define REST/GraphQL, OAuth/service auth, and permissions.
3. `data-mapping`: map provider records to canonical data.
4. `connector-implementation`: implement reusable adapters with injected transports.
5. `retries-rate-limits`: verify idempotent retries, write behavior, and rate limits.
6. `contract-tests`: execute fake-provider contract tests and publish failures.
7. `handover`: document extension points and live-provider limitations.
8. `approve-connector`: require named human acceptance or requested changes.

## Approval gates

Approval requires named reviewer, timestamp, authentication/mapping contracts, fake-provider tests, and live-provider limitations. Fake tests are not production approval.

## Failure handling

- Incomplete specification: stop without inventing provider operations.
- Existing artifacts: refuse overwrite and preserve content.
- Missing provider: use fake transport and report production behavior unverified.
- Test failure: publish failures and stop handover.
- Missing approval: keep the connector open.

## Recovery

The deterministic example runner refuses existing artifacts; automatic resume is not implemented. Review durable outputs and perform manual recovery from the first missing or stale stage in a new approved output directory. Never overwrite existing artifacts; missing sign-off is left to the reviewer.

## Outputs

Return discovery, contract/auth, data mapping, implementation, reliability, contract tests, handover, validation metadata, and approval decision, if one was recorded.

## Dependencies

Use connector skills, REST/GraphQL integrations, and Core testing/review capabilities by ID and version range. Python 3 is required only for deterministic example generation and tests.

## Safety

Use synthetic provider data, declare credential names without values, protect customer information, refuse to overwrite artifacts, and never infer production integration success from fake tests.

## Validation

Run REST/GraphQL unit tests and workflow acceptance tests for contracts, retries, incomplete specs, overwrite refusal, and schema/dependency validation. Record actual provider and host versions before changing compatibility from Untested.
