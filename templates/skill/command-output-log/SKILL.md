---
name: command-output-log
description: Use when running a test, build, or other command whose output may be truncated, and you need the complete log and actual exit status.
---

# Command output log

## Purpose

Run an authorized command while preserving its complete stdout, stderr, and actual exit status for diagnosis and reporting.

## Scope

Use this skill for noisy tests, builds, integration suites, and other commands whose output may be truncated. It captures output only; it does not fix the command, suppress failures, or rerun commands with unreviewed side effects.

## Trigger

Invoke when terminal output is likely to be truncated or a complete failure log is needed. Do not invoke when the user has not authorized execution or when the command has unreviewed destructive or externally visible effects.

## Inputs

- `command` (required): the executable and argument vector. Pass arguments directly without shell interpolation.
- `log-file` (optional): an existing ignored project log path. If absent, create a file in the system temp directory.

Validate the executable, arguments, and log destination before execution. Do not edit `.gitignore` merely to hold output.

## Procedure

1. Confirm that the user authorized this exact command and that its side effects are understood.
2. Select an existing ignored project log path or create a temporary log file.
3. Execute the argument vector directly, redirecting both stdout and stderr to the log. Do not evaluate the command through string interpolation.
4. Capture the command's exit status without overwriting it with a logging or read command.
5. Read enough of the log to verify output and, on failure, inspect the relevant error excerpt.
6. Report the log path, actual status, and concise result. Preserve the log for the user.

## Decision logic

- If no ignored project log directory exists, use the system temp directory.
- If delegation is unavailable, execute the same steps in the main session.
- If the command fails, report failure with the exact status and relevant log excerpt; do not continue as though it passed.
- If the command cannot start, report that it did not execute and do not invent an exit-status result from a different command.

## Outputs

- Complete log file containing stdout and stderr.
- Actual command exit status.
- Summary with log path, status, and relevant failure detail when present.

Follow `references/output-contract.md` for the response format.

## Dependencies

A compatible Bash shell is required. Agents, hooks, MCP servers, external services, and orchestration are optional and have no effect on the output contract.

## Error handling

- Missing or unsafe command input: stop before execution and request clarification.
- Unwritable log destination: stop without running the command and select an approved alternative.
- Unavailable executable: report the startup failure without claiming the command ran.
- Nonzero command status: preserve and report that exact status with log evidence.
- Sensitive log content: keep the log private and redact secrets from the response.

## Safety

Write only to the selected log file. Do not edit project ignore files, broaden permissions, change trust, or perform external writes. Logs may contain sensitive data; inspect before sharing and never expose secret values.

## Examples

`examples/basic.md` contains a synthetic success and failure scenario with expected statuses and log content.

## Validation

Run the scenarios in `tests/scenarios.json`. Confirm exact exit statuses, complete log content, no `.gitignore` edit, and no files outside the selected log destination. Maturity remains Draft until representative execution evidence is recorded on the declared hosts.
