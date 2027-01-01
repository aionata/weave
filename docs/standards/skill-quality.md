# WEAVE skill quality and maturity

**Version:** `weave.skill.quality/v1`
**Applies to:** all skills

## Principles

Quality is based on evidence. A valid manifest, successful generation or passing CI job does not make a skill Verified.

Maturity and host compatibility are separate:

- **Maturity** describes the skill's overall correctness, completeness, review, and reproducibility.
- **Host compatibility** describes execution on a specific host, host version, and adapter version.

A skill may have Verified maturity for its declared evaluation environments while another host remains Untested. A host cannot be marked Verified unless its own execution evidence passes.

## Evaluation dimensions

Each dimension receives a score from 0 to 4 and is worth 10% of the overall score.

| Dimension | Evaluation question |
|---|---|
| Correctness | Does the skill produce the intended behavior and truthful results on representative success and failure paths? |
| Completeness | Are required inputs, outputs, stages, edge cases, errors, and recovery covered without hidden steps? |
| Clarity | Can a user or agent understand the purpose, procedure, decisions, and outputs without outside context? |
| Scope discipline | Is this one focused capability with explicit non-goals and no unrelated behavior? |
| Reusability | Is the behavior valuable across appropriate projects and editions without copying another capability? |
| Portability | Are host requirements explicit, canonical instructions neutral, and safe fallbacks available? |
| Dependency documentation | Are capabilities, tools, integrations, versions, credentials, and unavailable behavior declared? |
| Security | Are write boundaries, permissions, data handling, secrets, external writes, and approvals safe? |
| Output quality | Are outputs useful, evidence-backed, correctly formatted, and free of invented results? |
| Reproducibility | Can another evaluator repeat scenarios and obtain the same result with recorded versions and evidence? |

## Scoring scale

| Score | Meaning |
|---:|---|
| 0 | Missing, invalid, unsafe, or contradicted by evidence |
| 1 | Major gaps; behavior is mostly unusable or unsupported |
| 2 | Usable foundation with significant gaps requiring work |
| 3 | Good and complete enough for the intended scope, with minor limitations |
| 4 | Excellent; representative evidence shows clear, robust, reproducible behavior |

The overall score is:

```text
round(sum of the ten dimension scores / 40 × 100)
```

Scores must link to evidence. A high score cannot waive a failed maturity gate, open blocker, unclear redistribution rights, or unavailable required execution.

## Maturity levels

### Draft

Entry criteria:

- Stable ID, purpose, scope, and source owner exist.
- Known gaps, dependencies, and risks are recorded.
- No false execution or compatibility claim is made.

Exit to Reviewed:

- All required canonical sections and a concrete example exist.
- Acceptance scenarios are defined.
- A domain review by someone other than the author is complete.
- Overall score is at least 60 and no dimension scores 0.
- No open blocker findings remain.

### Reviewed

Entry criteria:

- All Draft exit requirements pass.
- Dependencies, host requirements, safety, and redistribution concerns are documented.
- The evaluator is not the author (`evaluator.independent` is `true`).

Exit to Validated:

- Manifest, frontmatter, references, dependencies, and required reviews pass.
- Automated structural and acceptance-scenario checks pass.
- Overall score is at least 75 and no dimension scores below 2.
- Redistribution rights are confirmed for public skills.
- No open blocker or high findings remain.

### Validated

Entry criteria:

- All Reviewed exit requirements pass.
- Declared automated checks pass in the pinned CI environment.
- Output paths, generated artifacts, and dependency graphs are consistent.
- Known limitations and skipped scenarios are documented.

Exit to Verified:

- Overall score is at least 90 and no dimension scores below 3.
- Every required evaluation environment executes all required scenarios successfully.
- Host, host version, adapter version, OS/environment, execution time, scenario IDs, results, and limitations are recorded.
- Safety and redistribution checks are complete.
- No open blocker or high findings remain.

### Verified

Entry criteria:

- All Validated exit requirements pass.
- Representative execution evidence is reproducible by another evaluator.
- The output contract and safety behavior hold under success, failure, and unavailable-dependency paths.

Verified does not mean every host, integration, or production environment is supported. It applies only to the recorded evaluation scope.

## Host compatibility states

| State | Evidence required |
|---|---|
| Verified | All required scenarios passed on the recorded host and adapter versions |
| Partial | Some scenarios passed; failed, skipped, or unsupported surfaces are explicit |
| Unsupported | Required behavior cannot run and no safe fallback exists |
| Untested | Execution evidence is absent or insufficient |

Manifest validation and adapter generation can support structural review but cannot produce Verified compatibility. Live integrations and interactive host behavior need separate evidence when deterministic tests cannot cover them.

## Findings and blocking rules

- **Blocker:** unsafe behavior, missing redistribution rights, fabricated results, or fundamental inability to perform the capability. Blocks every maturity level beyond Draft and public distribution.
- **High:** material correctness, security, dependency, or reproducibility defect. Blocks Validated and Verified.
- **Medium:** significant but bounded gap. Must be resolved or explicitly accepted before raising maturity.
- **Low:** minor improvement that does not undermine the capability's contract.

A score cannot compensate for an open blocking finding or unavailable required scenario. Accepted limitations identify the decision maker, reason, affected scope, and review date.

## Regression handling

A regression is a previously working behavior that now fails, or new evidence showing that a previous claim was wrong.

1. Record the affected capability/version, host/environment, failed scenario, and evidence.
2. Immediately lower compatibility to `Partial` when only some surfaces fail or `Untested` when the evidence no longer supports the claim.
3. Lower maturity to the highest level whose gates still pass. Do not leave a skill Verified after a required scenario fails.
4. Add or update a regression scenario that demonstrates the failure before changing behavior.
5. Implement the smallest correction and run all affected structural, acceptance, safety, and host checks.
6. Restore maturity/compatibility only after the corresponding evidence passes again.
7. Assign the appropriate semantic-version bump and document affected dependents.

Remove skills with security, confidentiality or ownership problems immediately.

## Deprecation and removal

Before deprecation:

- Record reason, replacement, affected dependents, user impact, and migration guidance.
- Preserve provenance, license notices, and execution history.
- Update dependency constraints, registry/catalog entries, and compatibility claims.
- Use the appropriate semantic-version boundary.

Deprecated skills receive no new Verified claim. Removal occurs only after dependent migration unless there is a security, confidentiality or ownership problem.

## Evaluation record

Every maturity decision produces a record conforming to `schemas/skill-quality.schema.json`. The record includes evaluator, criterion evidence, overall score, gates, findings, environments, compatibility, regressions, and deprecation state.

`templates/skill/evaluation-checklist.md` is the working template. Fill it with real evidence, not hypothetical results.
