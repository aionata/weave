---
name: context-audit
description: Audit a repository's entire context surface — root and nested CLAUDE.md, AGENTS.md/GEMINI.md, skills, and memory — against context-engineering theory (the six context types and the static-vs-dynamic tradeoff). Use whenever the user wants to evaluate, review, lint, clean up, or shrink a CLAUDE.md or any agent instruction file; asks whether their context is bloated, stale, contradictory, or well-structured; wants to know what belongs in static context vs. a skill/reference/memory; or mentions "context engineering", "context audit", "is my CLAUDE.md any good", "trim my instructions", or "what should I extract from CLAUDE.md". Reports findings and drafts proposed edits for approval — it never rewrites files on its own.
---

# context-audit

## Purpose

Audit instruction files, skills, and memory for duplication, contradiction, staleness, and excessive static context, then propose edits for approval.

## Scope

This capability owns only that responsibility and does not claim live scans, browser execution, or installed-host compatibility.

## Trigger

Audit a repository's entire context surface — root and nested CLAUDE.md, AGENTS.md/GEMINI.md, skills, and memory — against context-engineering theory (the six context types and the static-vs-dynamic tradeoff). Use whenever the user wants to evaluate, review, lint, clean up, or shrink a CLAUDE.md or any agent instruction file; asks whether their context is bloated, stale, contradictory, or well-structured; wants to know what belongs in static context vs. a skill/reference/memory; or mentions "context engineering", "context audit", "is my CLAUDE.md any good", "trim my instructions", or "what should I extract from CLAUDE.md". Reports findings and drafts proposed edits for approval — it never rewrites files on its own.

## Inputs

- `context-root` (required): Repository or context root to inspect
- `scope` (optional): Specific instruction, skill, memory, or configuration paths to include
- `review-mode` (optional): Delegated or sequential review, defaulting to available host capability

## Procedure

1. Resolve scope and discover instructions, knowledge, memory, examples, tools, and guardrails without editing them
2. Assess static-versus-dynamic placement, coverage, coherence, and extraction using placement, coverage, coherence, and extraction reviewers
3. Run every review dimension across every batch and use sequential main-session review when delegation is unavailable
4. Deduplicate findings, assign severity centrally, and include clean dimensions and unassessed scope
5. Draft before/after edits and request explicit approval before modifying files

## Decision logic

The six context types are Instructions, Knowledge, Memory, Examples, Tools, and Guardrails. Sequential review must disclose that it lacked independent contexts. Do not rewrite files automatically or invent findings to fill a dimension.

## Outputs

- `audit-report`: Prioritized, deduplicated findings with file/line evidence and clean dimensions
- `proposed-edits`: Before/after extraction proposals awaiting explicit approval

Include actual execution evidence, unavailable steps, and limitations.

## Dependencies

Dependencies and integrations are declared in `capability.json`. Use the target project's existing toolchain and shared capabilities rather than duplicating procedures.

## Error handling

Stop on invalid input, missing required tools or access, unsafe changes, or failed approval checks. Preserve user work and report actual failures without inventing results.

## Safety

Preserve source files and secrets. Read only the selected context surface and do not edit global skill bodies without explicit approval.

## Examples

`examples/workflow.md` contains synthetic acceptance scenarios and is not evidence of execution.

## Validation

Run `tests/scenarios.json` and the relevant executable checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
