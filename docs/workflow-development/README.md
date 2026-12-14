# Workflow development

Define the workflow contract and a failing scenario before implementing a runner. Use an existing Enterprise workflow as the structural example.

A workflow needs:

- A Mermaid `flowchart LR` inside **Ordered stages**, with nodes and edges matching the manifest stage order, plus explicit accepted and rejected/pending outcomes.
- Explicit trigger, inputs, preconditions, and empty-output ownership.
- Ordered capability and human-approval stages with stable IDs/version ranges.
- Durable outputs, failure actions, recovery rules, and stale-artifact behavior.
- Sequential fallback when agents or orchestration are unavailable.
- Declared tools/integrations, least-privilege writes, and synthetic test data.
- Validation that proves both successful and blocked paths.

Runners must validate all input before writing, refuse destructive overwrites, preserve measured versus estimated labels, and return nonzero for failed required gates. They must never convert POC success, generated reports, or pending approvals into production readiness. Automatic resume is not implemented: declare `manual-recovery-only`, preserve durable evidence, and direct reviewers to continue manually in a new approved output directory.

```sh
python3 enterprise/workflows/poc-to-production/scripts/run-workflow.py \
  --poc examples/enterprise/poc-to-production/poc.json \
  --out /tmp/weave-transition-demo
```

The supplied example intentionally exits nonzero with `TRANSITION_BLOCKED`. This is correct evidence of open gates, not a failing test or deployment attempt. Add acceptance tests under `tests/enterprise/` and declare runner scenarios in the workflow manifest.

See [workflow concepts](../concepts/workflows.md) and [workflow standards](../standards/workflow-standard.md).
