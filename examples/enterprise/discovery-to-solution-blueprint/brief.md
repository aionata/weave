# Synthetic enterprise brief: LogiTrack

## Summary

A hypothetical regional distributor wants delivery-status visibility across its existing order system and driver mobile application. This is a synthetic example with no real customer infrastructure or metrics.

## Stakeholders

- Operations lead owns delivery outcomes and exception handling.
- IT integration owner owns the order API and deployment changes.
- Customer support needs to answer delivery-status questions.
- Drivers update delivery milestones in the mobile app.
- Security reviewer owns identity, data minimization, and approval.

## Current State

- The order system exposes an existing REST API.
- Drivers update milestones manually in the mobile app.
- Support staff call operations when customers ask for delivery status.
- Throughput, latency, availability, and production capacity have not been measured for this example.

## Problem

Delivery updates are delayed and support staff cannot reliably see the latest milestone or exception. The organization wants a shared status view without replacing either existing system.

## Desired Outcome

- A shared read model contains order status, latest milestone, and exception state.
- Support can search by order reference and see when the status was last updated.
- Failed or delayed updates are visible as operational exceptions.
- Existing order and mobile systems remain in place.

## Constraints

- Integrate through the existing API gateway.
- Use the existing OAuth2 identity provider for service and user access.
- Minimize customer personal data in the read model and logs.
- Use deterministic integration logic; AI is not required for the initial solution.
- Use synthetic order and driver events for design and validation.

## Unknowns

- What transaction volume, peak rate, and data retention are required?
- Which cloud region, availability target, RTO, and RPO apply?
- Is an approved event bus available, or must polling be used initially?
- Which OAuth2 scopes and support roles are required?
- What operational budget and deployment ownership apply?
