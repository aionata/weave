# WEAVE agent standard

**Version:** `weave.agent/v1`
**Status:** Phase 2 canonical format

## Purpose

An WEAVE agent is a specialist role with bounded responsibility, expertise, tools, constraints, and escalation behavior. Agents are used only when isolated context, independent review, specialist permissions, or parallel execution adds value. A skill that can run correctly in the main session should not require an agent.

## Required structure

```text
<agent-name>/
├── capability.json
├── AGENT.md
├── references/           # optional specialist knowledge
├── examples/             # optional synthetic scenarios
└── tests/
    └── scenarios.json    # optional at Draft; required before Validated
```

`capability.json` is authoritative for metadata and role contracts. `AGENT.md` is the human/agent prompt and procedure. Both must exist.

## Role contract

The manifest `role` declares:

- **Responsibility:** one clear outcome and what the agent does not own.
- **Expertise:** domain knowledge and evidence methods needed for the role.
- **Inputs:** required and optional context, artifacts, and constraints.
- **Expected outputs:** findings, artifacts, verdicts, evidence, and response format.
- **Allowed tools:** minimal repository, execution, or integration capabilities.
- **Constraints:** read-only/write boundaries, prohibited behavior, evidence requirements, and stop conditions.
- **Escalation:** when to request context, domain review, security review, or human approval.

Model tiers are not portable requirements. If a role needs a particular reasoning level, express the required behavior and evaluation evidence instead of assuming a named model exists on every host.

## AGENT.md sections

The prompt contains these sections in order:

1. **Role** — identity and intended use.
2. **Responsibility** — owned outcome and non-goals.
3. **Expertise** — specialist knowledge and evidence methods.
4. **Inputs** — required context and validation.
5. **Expected outputs** — exact artifacts and evidence.
6. **Allowed tools** — minimal capabilities and restrictions.
7. **Constraints** — safety, scope, and evidence rules.
8. **Escalation behavior** — missing context, uncertainty, security issues, and human decisions.
9. **Validation** — scenarios that demonstrate correct role behavior.

Keep operational details in `references/` when they are not needed for every invocation. Do not copy a general skill into an agent prompt; reference its capability ID.

## Tool and integration boundaries

Allowed tools are capabilities such as `repository-read`, `repository-search`, or `test-execution`, not hardcoded host tool names. Integrations declare operations and credential names without embedding values.

An agent with write access needs explicit write scopes and approval behavior. Read-only review agents must not edit code, create tickets, publish reviews, or change configuration.

## Fallback behavior

Unsupported agent delegation falls back to sequential main-session execution with the same inputs, outputs, evidence, and approval gates. Parallel execution is an optimization, not a correctness requirement.

A fallback must disclose loss of independent context where that affects review confidence. It must not claim independent review occurred in a single shared context.

## Validation

Agent scenarios verify:

- Responsibility and scope boundaries.
- Expected inputs and output contracts.
- Evidence-backed findings and non-findings.
- Tool restrictions and prohibited writes.
- Missing-context and escalation behavior.
- Sequential fallback behavior where supported.

`Verified` requires execution evidence with the actual agent implementation on the recorded host and adapter versions. A schema-valid agent definition or generated TOML/Markdown view is insufficient.

## Template

`templates/agent/repository-reviewer/` demonstrates a read-only repository review agent that returns file/line-backed findings and escalates missing context or potential security issues.
