# WEAVE skill evaluation checklist

Use this checklist with `docs/standards/skill-quality.md` and `schemas/skill-quality.schema.json`. Replace every angle-bracket field with actual evidence. Do not check a gate that did not run.

## Evaluation identity

- Skill ID: `<weave.domain.name>`
- Skill version: `<major.minor.patch>`
- Evaluation date: `<YYYY-MM-DD>`
- Evaluator and role: `<name, role>`
- Independent of author: `<yes/no>`
- Public distribution intended: `<yes/no>`
- Source/provenance reviewed: `<paths and evidence>`

## Structural review

- [ ] `capability.json` passes `schemas/skill.schema.json`.
- [ ] Directory name, manifest name, and `SKILL.md` frontmatter name match.
- [ ] Manifest and frontmatter descriptions match exactly and do not exceed 1024 characters.
- [ ] All 12 required body sections exist in the required order.
- [ ] References, scripts, examples, and scenario paths exist without absolute paths or traversal.
- [ ] No generated file was edited directly.
- [ ] No host-specific permission, model, hook, or MCP assumption is presented as host-neutral.

Evidence: `<commands, outputs, and file references>`

## Dimension scores

Assign 0–4 from the rubric. Every score needs evidence; do not use the overall score to hide a weak dimension.

| Dimension | Score | Evidence and scenarios | Findings/limitations |
|---|---:|---|---|
| Correctness | `<0–4>` | `<evidence>` | `<findings>` |
| Completeness | `<0–4>` | `<evidence>` | `<findings>` |
| Clarity | `<0–4>` | `<evidence>` | `<findings>` |
| Scope discipline | `<0–4>` | `<evidence>` | `<findings>` |
| Reusability | `<0–4>` | `<evidence>` | `<findings>` |
| Portability | `<0–4>` | `<evidence>` | `<findings>` |
| Dependency documentation | `<0–4>` | `<evidence>` | `<findings>` |
| Security | `<0–4>` | `<evidence>` | `<findings>` |
| Output quality | `<0–4>` | `<evidence>` | `<findings>` |
| Reproducibility | `<0–4>` | `<evidence>` | `<findings>` |

Overall score calculation:

```text
round(<sum of ten scores> / 40 × 100) = <0–100>
```

## Dependency and safety review

- [ ] Required/optional capabilities and version ranges resolve without cycles.
- [ ] Tools and runtime versions are declared.
- [ ] Integrations, operations, credential names, and permissions are declared without secret values.
- [ ] Agent, hook, MCP, orchestration, and context requirements have host-neutral fallbacks.
- [ ] Missing tools/credentials produce explicit unavailable results rather than fabricated success.
- [ ] Write scopes and generated-output ownership are enforced.
- [ ] External writes and destructive actions require the documented approvals.
- [ ] Logs, examples, and outputs contain no unapproved secrets, customer data, or confidential identifiers.
- [ ] Redistribution and third-party notices are approved for the intended distribution.

Evidence: `<resolver output, safety scenarios, ownership review>`

## Findings

| Severity | Area | Description and evidence | Status | Decision/owner |
|---|---|---|---|---|
| `<blocker/high/medium/low>` | `<area>` | `<finding and evidence>` | `<open/resolved/accepted>` | `<decision>` |

- [ ] No open blocker remains beyond Draft.
- [ ] No open blocker or high finding remains for Validated or Verified.
- [ ] Accepted limitations have an owner, reason, scope, and review date.

## Maturity gates

### Draft

- [ ] Stable ID, purpose, scope, owner, dependencies, and known gaps are documented.
- [ ] No unsupported execution or compatibility claim is made.

### Reviewed

- [ ] All required sections and a synthetic example exist.
- [ ] Acceptance scenarios are defined.
- [ ] Independent review is complete.
- [ ] Overall score is at least 60 and every dimension is at least 1.
- [ ] Structural and required reviews pass.

### Validated

- [ ] Overall score is at least 75 and every dimension is at least 2.
- [ ] Manifest, references, dependencies, and generated outputs are consistent.
- [ ] Automated structural and acceptance-scenario checks pass in the pinned CI environment.
- [ ] Redistribution is approved when public distribution is intended.

### Verified

- [ ] Overall score is at least 90 and every dimension is at least 3.
- [ ] Every required evaluation environment passes every required scenario.
- [ ] Actual execution evidence is reproducible and attached.
- [ ] Safety and redistribution approvals are complete.
- [ ] No unsupported host is included in the Verified claim.

## Execution evidence

Add one row per environment. `blocked` and `failed` scenarios cannot support Verified.

| Environment ID | Host + version | Adapter version | OS/environment | Executed at | Scenario IDs + results | Evidence paths | Limitations |
|---|---|---|---|---|---|---|---|
| `<id>` | `<host/version>` | `<version>` | `<os/env>` | `<timestamp>` | `<ids and passed/failed/blocked>` | `<logs/reports>` | `<limitations>` |

Execution notes and skipped integrations: `<actual notes>`

## Compatibility decision

| Host | State | Host versions | Adapter version | Evidence environment IDs | Unsupported/partial surfaces |
|---|---|---|---|---|---|
| Claude Code | `<Verified/Partial/Unsupported/Untested>` | `<versions>` | `<version>` | `<ids>` | `<surfaces>` |
| Codex | `<Verified/Partial/Unsupported/Untested>` | `<versions>` | `<version>` | `<ids>` | `<surfaces>` |
| Kimi Code | `<Verified/Partial/Unsupported/Untested>` | `<versions>` | `<version>` | `<ids>` | `<surfaces>` |

## Regression review

- Regression found: `<yes/no>`
- Affected versions and environments: `<versions/environments>`
- Failed scenario and evidence: `<scenario/evidence>`
- Previous and new maturity: `<maturity>`
- Previous and new compatibility: `<state>`
- Regression scenario added before fix: `<path>`
- Remediation and rerun evidence: `<changes/results>`

For a required failure, lower maturity/compatibility before fixing. Restore claims only after all affected gates pass.

## Deprecation review

- Deprecated: `<yes/no>`
- Replacement capability: `<ID or none>`
- Reason and notice: `<reason>`
- Affected dependents and user impact: `<dependents>`
- Migration guidance and date: `<guidance/date>`
- Registry/catalog/dependency updates: `<evidence>`

Security, confidentiality, or ownership takedowns follow immediate governance procedures rather than the normal deprecation window.

## Final decision

- Maturity: `<Draft/Reviewed/Validated/Verified>`
- Overall score: `<0–100>`
- Compatibility by host: `<states>`
- Open findings: `<findings>`
- Accepted limitations: `<limitations>`
- Required next actions: `<actions>`
- Reviewer signoff and date: `<reviewer/date>`

Confirm before signing:

- [ ] Every checked gate ran and has evidence.
- [ ] Every Verified claim has successful execution in the recorded environment.
- [ ] The record validates against `schemas/skill-quality.schema.json`.
- [ ] Documentation and registry output match the actual result.
