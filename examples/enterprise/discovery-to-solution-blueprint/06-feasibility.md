# Feasibility and automation opportunity

## Automation pattern selection

A deterministic integration workflow is appropriate for validation, mapping, status updates, and exception detection. Agentic orchestration is not selected because no autonomous judgment is required by the supplied facts.

## Feasibility boundaries

- Existing REST API and API gateway support an integration path.
- OAuth2 identity can be used after scopes are approved.
- Event bus versus polling remains an open technical decision.

**No ROI, transaction volume, availability target, or production capacity is assumed.** These must be measured or approved before implementation.

## Open decisions

- What transaction volume, peak rate, and data retention are required?
- Which cloud region, availability target, RTO, and RPO apply?
- Is an approved event bus available, or must polling be used initially?
- Which OAuth2 scopes and support roles are required?
- What operational budget and deployment ownership apply?
