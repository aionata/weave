# WEAVE workflow standard

**Version:** `weave.workflow/v1`
**Status:** Phase 2 canonical format

## Purpose

An WEAVE workflow composes skills, agents, integrations, other workflows, and human decisions into a reproducible outcome. Workflows reference capability IDs and versions; they do not copy the procedures of those capabilities.

Sequential main-session execution is the portable baseline. Parallel agents, native orchestration, and lifecycle hooks may optimize execution but must not change approval or safety semantics.

## Required structure

```text
<workflow-name>/
├── capability.json
├── WORKFLOW.md
├── references/           # optional detailed contracts
├── scripts/              # optional deterministic workflow runners and helpers
├── examples/             # optional synthetic walkthroughs
└── tests/
    └── scenarios.json    # optional at Draft; required before Validated
```

`capability.json` owns the stage graph, dependencies, gates, recovery, and evidence. `WORKFLOW.md` explains the procedure and decision logic.

## Workflow contract

Every workflow declares:

- **Trigger:** when the workflow applies and when it does not.
- **Inputs:** repositories, requests, configuration, and approval inputs.
- **Preconditions:** required artifacts, access, repository state, and human decisions.
- **Ordered stages:** capability references, inputs/outputs, requirements, and failure behavior.
- **Approval gates:** decision, evidence, and who must decide.
- **Failure handling:** stop, fallback, retry, or unavailable behavior.
- **Recovery:** durable artifacts and rules for resuming without repeating unsafe work.
- **Outputs:** artifacts, evidence, limitations, and final decision.

## Stage model

A capability stage contains:

- Stable stage ID and optional display name.
- `capability` reference with ID and semantic-version range.
- Required flag and input/output mappings.
- Failure action and recovery behavior.
- Optional approval gate with required decision and evidence.

An approval stage uses `type: approval` and records human decision evidence instead of a capability reference.

A stage must not embed the referenced skill or agent's implementation. The executor resolves the capability through the registry and reports any unavailable dependency before starting dependent stages.

## Failure and recovery

Failure behavior distinguishes:

- Invalid inputs or preconditions: stop before side effects.
- Missing tool, integration, or host feature: use the declared fallback or report unavailable.
- Failed validation: preserve the actual status and stop dependent approval stages.
- Human rejection or requested changes: resume at the named stage with preserved evidence.
- External-write failure: retain local work and report actual remote state; never claim success.

Durable artifacts must be sufficient to determine the next stage without relying on chat history. Recovery must not repeat destructive or externally visible work without fresh approval.

## WORKFLOW.md sections

1. **Trigger** — invocation and exclusions.
2. **Inputs** — required and optional inputs.
3. **Preconditions** — required state and access.
4. **Ordered stages** — stage graph and data flow.
5. **Approval gates** — decisions and evidence.
6. **Failure handling** — stop/fallback/unavailable behavior.
7. **Recovery** — artifacts and resume rules.
8. **Outputs** — artifacts and response contract.
9. **Dependencies** — capabilities, tools, integrations, and hosts.
10. **Safety** — write, credential, and external-action boundaries.
11. **Validation** — scenarios and execution evidence.

## Validation

Workflow scenarios cover:

- Successful end-to-end composition.
- Missing precondition or capability.
- Validation failure and blocked approval.
- Human requested-changes recovery.
- Agent/orchestration-unavailable sequential fallback.
- External-write failure and actual remote-state reporting where applicable.

`Verified` requires execution of the workflow's stages in the declared environment. Simulated stages must be labelled and cannot prove real integrations or production readiness.

## Template

`templates/workflow/change-review/` composes the command-output-log skill and repository-reviewer agent with a human approval gate and durable recovery artifacts.
