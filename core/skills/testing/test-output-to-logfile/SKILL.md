---
name: test-output-to-logfile
description: Capture verbose test or build output to a log file when terminal output is likely to be truncated. Use for long-running tests, end-to-end suites, integration suites, and noisy build commands.
---

# test-output-to-logfile

## Purpose

Capture complete test or build output while preserving the exact command status and failure evidence.

## Scope

When running test scripts or any command that may produce large output (e.g. end-to-end tests, integration tests, build scripts): This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Capture verbose test or build output to a log file when terminal output is likely to be truncated. Use for long-running tests, end-to-end suites, integration suites, and noisy build commands.

## Inputs

- `command` (required): Authorized executable and argument vector
- `log-file` (optional): Ignored project log path or system temp file

## Procedure

1. Choose an existing ignored output location or system temp file
2. Execute the authorized argument vector with stdout and stderr redirected
3. Capture the exact exit status before reading the log
4. Read relevant success or failure evidence and preserve the log

## Decision logic

Do not edit `.gitignore` just to hold output. A log command or read must never replace the original command's status.

## Outputs

- `log-file`: Complete stdout and stderr
- `exit-status`: Actual command exit status

Include actual results, skipped behavior, and unavailable dependencies.

## Dependencies

See `capability.json` for capability, tool, integration, and host requirements. Shared procedures are referenced by capability ID rather than copied.

## Error handling

Stop on invalid inputs, missing required dependencies, unsafe behavior, or failed approval checks. Preserve user work and report actual failures and partial evidence.

## Safety

Use synthetic or user-authorized project content, redact secrets from logs and reports, and preserve existing user work before any write. External writes: none. Destructive behavior is not part of the default workflow.

## Examples

`examples/workflow.md` contains synthetic success and failure scenarios. These define acceptance inputs and are not evidence of execution.

## Validation

Run `tests/scenarios.json` and relevant real project checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
