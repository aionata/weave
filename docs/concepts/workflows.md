# Workflows

Workflows compose capabilities in ordered stages. A `workflow.json`-equivalent canonical `capability.json` declares inputs, preconditions, capability and approval stages, outputs, failure handling, recovery, dependencies, safety, validation, and host requirements.

Stages exchange durable named artifacts. Approval stages record named human decisions; generating an approval document with `pending` status is not approval. Failed required gates remain visible and block success claims. A workflow must not overwrite existing artifacts without authorization.

WEAVE examples use deterministic Python runners with synthetic fixtures. These runners demonstrate contracts and failure behavior without live service integrations. Native host orchestration is optional: every workflow has a sequential main-session fallback. Automatic resume is not implemented; all workflows use `manual-recovery-only`, preserve existing outputs, and require reviewed manual continuation in a new output directory. No host is considered compatible merely because a runner works outside that host.

The POC-to-production workflow demonstrates the distinction between demo success and readiness: missing load, rollback, security, or integration evidence blocks transition and never triggers deployment.

See [workflow development](../workflow-development/README.md) and the [quickstart](../getting-started/quickstart.md).
