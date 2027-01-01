# Workflow development

Write the workflow contract and a failing scenario before the runner. Use an existing Enterprise workflow as an example.

A workflow needs:

- A Mermaid `flowchart LR` under **Ordered stages** that matches the manifest stage order and shows accepted and rejected or not signed off outcomes.
- A trigger, inputs, preconditions and an empty output directory.
- Capability and approval stages with IDs and version ranges.
- Durable outputs, failure actions, recovery rules and stale-artifact behavior.
- A sequential fallback when agents or orchestration are unavailable.
- Declared tools and integrations, least-privilege writes and synthetic test data.
- Tests for both the successful and the blocked path.

A runner must validate all input before writing, refuse to overwrite, keep measured and estimated values labelled, and exit nonzero when a required gate fails. It must not present a successful POC, a generated report or a blank sign-off as production readiness.

The included runners do not resume automatically. Declare `manual-recovery-only`, keep the evidence, and tell reviewers to continue by hand in a new output directory.

```sh
python3 enterprise/workflows/poc-to-production/scripts/run-workflow.py \
  --poc tests/fixtures/workflow-inputs/poc.json \
  --out /tmp/weave-transition-demo
```

This example exits nonzero with `TRANSITION_BLOCKED` because gates are still open. That is the expected result.

Add tests under `tests/enterprise/` or `tests/forge/` and declare scenarios in the manifest.

See [workflow concepts](../concepts/workflows.md) and the [workflow standard](../standards/workflow-standard.md).
