# Orchestration, memory, and recovery

- Validate document metadata.
- Look up document ID for idempotent replay.
- Apply the routing rule and record the explanation.
- Persist an audit event and return the decision.
- Route missing/ambiguous fields to manual triage.

No persistent agent memory is needed. Recovery resumes from the document ID and recorded audit state without repeating external writes.
