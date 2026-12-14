# Git and engineering workflow migration report

**Task:** WEAVE Task 3.2 — Migrate and refine Git and engineering workflows  
**Date:** 2026-12-11  
**Source:** External `agents` repository at `1e138c6725feb6a1476255453aa597bc8004d065`

## Scope

Refined 12 canonical Core skills:

- `git-pr-diff`
- `clean-changed-files`
- `incremental-development`
- `test-output-to-logfile`
- `fix-test-contexts`
- `generate-tests`
- `git-commit`
- `create-mr`
- `fix-mr`
- `organize-commits`
- `review-for-regressions`
- `review-your-work`

The source repository and its installations were not modified.

## Changes and rationale

### Canonical structure

Each skill now has:

- A schema-valid `capability.json` with stable WEAVE identity, edition, dependencies, safety, provenance, validation, compatibility, and distribution metadata.
- A `SKILL.md` with all 12 required sections in the standard order.
- Structured inputs, outputs, acceptance criteria, and explicit unavailable-dependency behavior.
- Concrete synthetic examples and two behavior scenarios per skill.
- Source IDs and source paths in migration provenance.

These changes make the workflows independently understandable and mechanically testable instead of dependent on their original repository layout.

### Provider boundaries

`create-mr` and `fix-mr` now separate provider-neutral procedures from provider operations:

- GitHub uses `pull-requests.create`, `pull-requests.view`, `pull-requests.comments`, and `pull-requests.diff`.
- GitLab uses `merge-requests.create`, `merge-requests.view`, `merge-requests.comments`, and `merge-requests.diff`.

Both integrations declare CLI authentication, external-write approval, unavailable fallbacks, and readback requirements. No live forge calls were made.

### Preserved safeguards

- Conventional Commit format and DCO signoff.
- Protected/default-branch approval and detached-HEAD refusal.
- Merge-base calculation instead of branch-tip comparison.
- Atomic commits and preservation of staged, unstaged, and untracked work.
- No destructive reset/clean/checkout behavior by default.
- Changed-region quality checks without claiming full-project coverage.
- Exact command statuses and complete logs.
- Evidence-backed findings with no invented APIs, execution, or coverage.
- External-write approval and readback verification.
- Representative-change validation before repeating a pattern.

### Host and dependency adaptation

Dynamic shell context, Claude-only permissions, and direct host tool assumptions were removed from canonical procedures. Dependencies and optional integrations are now declared in manifests, with sequential and unavailable fallbacks. Compatibility remains Untested on Claude Code, Codex, and Kimi Code.

## Verification

All **29 tests passed**, covering the validator and Core registry/migration behavior.

Specific executable evidence included:

- A real temporary Git repository where merge-base diff returned `feature.txt` and excluded unrelated `upstream.txt`.
- A real signed commit whose message contained `Signed-off-by`.
- A failing command whose log contained `boom` and whose exact exit status remained `7`.
- Twenty-four concrete workflow scenario definitions with inputs and expected results.
- GitHub and GitLab integration declarations and external-write approval for `create-mr` and `fix-mr`.
- Registry generation for 24 P0 skills and three integrations, sorted by stable ID.
- Full dependency/fallback preservation in `core/registry.json`.
- Deterministic registry regeneration.

The validator accepted all 24 P0 skills and all three integrations with no schema, path, dependency, or compatibility failures.

## Compatibility

No Git workflow is marked Verified. Representative `find-usage` execution passed on Codex 0.177.3 and Kimi Code 2.10.0, but that does not verify the Git capabilities in this report or their interactive approval flows.

## Known limitations

- No live GitHub/GitLab MR/PR creation, comment retrieval, or readback was exercised.
- Not every declarative workflow scenario has its own automated runner yet.
- Git-specific host discovery and interactive approval flows were not tested; representative `find-usage` host evidence belongs to a different capability.
- P0 skills remain Draft until their required acceptance and host evidence is complete.

## Current status

All 24 retained Core skills are validated Draft capabilities with neutral maintainer-owned provenance. Current work is release closure rather than additional migration: independent review, explicit host/platform scope, security-reporting setup, frozen-commit evidence, and final maintainer approval.
