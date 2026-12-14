# Problem framing

## Facts from the brief

Delivery updates are delayed and support staff cannot reliably see the latest milestone or exception. The organization wants a shared status view without replacing either existing system.

## Desired outcome

- A shared read model contains order status, latest milestone, and exception state.
- Support can search by order reference and see when the status was last updated.
- Failed or delayed updates are visible as operational exceptions.
- Existing order and mobile systems remain in place.

## Assumptions and unknowns

- What transaction volume, peak rate, and data retention are required?
- Which cloud region, availability target, RTO, and RPO apply?
- Is an approved event bus available, or must polling be used initially?
- Which OAuth2 scopes and support roles are required?
- What operational budget and deployment ownership apply?

## Success evidence to establish

- Support can retrieve the latest milestone by order reference.
- Delayed or failed updates become visible as exceptions.
- Existing systems remain in place.

No business metric, customer outcome, or production capacity is inferred.
