---
name: python-lint-fix
description: Fix Python linting errors including line length, import order, and style issues using ruff. Use when ruff check fails or before committing Python code.
---

# python-lint-fix

## Purpose

Detect and fix Ruff violations using the target project's preferred invocation while preserving remaining diagnostics.

## Scope

This capability owns only that responsibility and does not claim live scans, browser execution, or installed-host compatibility.

## Trigger

Fix Python linting errors including line length, import order, and style issues using ruff. Use when ruff check fails or before committing Python code.

## Inputs

- `target-paths` (required): Python files or directories to lint
- `project-command` (optional): Existing Ruff or uv invocation from the target project

## Procedure

1. Detect the project command: prefer `uv run ruff` when the project already uses uv; otherwise use `ruff`
2. If neither command exists, stop and report Ruff unavailable without editing files
3. Run `<ruff-command> check --fix <target>` for safe automatic fixes
4. Run `<ruff-command> format <target>` for consistent formatting
5. Run `<ruff-command> check <target>` and report remaining violations and actual status

## Decision logic

Use the target project's settings and do not install a new linter or change configuration merely to make checks pass. A missing linter stops the workflow before edits.

## Outputs

- `lint-results`: Applied fixes, formatting, remaining diagnostics, and actual command results

Include actual execution evidence, unavailable steps, and limitations.

## Dependencies

Dependencies and integrations are declared in `capability.json`. Use the target project's existing toolchain and shared capabilities rather than duplicating procedures.

## Error handling

Stop on invalid input, missing required tools or access, unsafe changes, or failed approval checks. Preserve user work and report actual failures without inventing results.

## Safety

Preserve project configuration and review automatic fixes before reporting completion.

## Examples

`examples/workflow.md` contains synthetic acceptance scenarios and is not evidence of execution.

## Validation

Run `tests/scenarios.json` and the relevant executable checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
