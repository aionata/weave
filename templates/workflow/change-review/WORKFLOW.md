# Change review workflow

## Trigger

Use when a complete repository diff and an authorized validation command exist. Do not start with an uncertain merge base or unreviewed destructive/external effects.

## Inputs

- `repository-root`: repository containing the change.
- `diff`: complete change diff.
- `validation-command`: authorized executable and argument vector.

## Preconditions

Confirm the merge base, complete diff, authorized command, repository access, and an approved validation log destination. Stop on any missing precondition.

## Ordered stages

1. **validate-changes** invokes `weave.testing.command-output-log`. It produces `validation-log` and `validation-status`.
2. **review-changes** invokes `weave.review.repository-reviewer` only after validation succeeds. It produces `review-findings` and `review-coverage`.
3. **approve-review** requires a human to approve or request changes using the actual status and findings. It produces `approval-decision`.

Agent and native orchestration are optional. Execute the same stages sequentially using durable artifacts when they are unavailable.

## Approval gates

Approval requires the named reviewer, timestamp, validation log/status, and review findings or explicit no-findings result. Silence and missing artifacts leave the decision pending.

## Failure handling

- Validation failure: stop before review or approval and report the actual status.
- Review failure: report incomplete review without treating validation or review as complete.
- Missing agent/orchestration: use sequential execution and disclose loss of independent review context.
- Pending decision: stop without inferring approval.

## Recovery

Persist `validation-log`, `validation-status`, `review-findings`, `review-coverage`, and `approval-decision`.

Resume at the first stage whose required artifact is absent or stale. Do not rerun validation unless inputs changed or fresh approval exists. Missing approval evidence always means pending.

## Outputs

Return the validation log, actual exit status, findings/coverage, and recorded approval decision or pending state. Include any unassessed behavior and unavailable dependencies.

## Dependencies

- `weave.testing.command-output-log` >=1.0.0 <2.0.0.
- `weave.review.repository-reviewer` >=1.0.0 <2.0.0.
- Compatible Bash shell.

No MCP or external service is required.

## Safety

Write only validation/review/decision artifacts. Make no external writes. Redact secrets from logs and findings. Human approval is mandatory and cannot be inferred from tool output.

## Validation

Run `tests/scenarios.json` for success, validation failure, sequential fallback, and artifact recovery. Actual host execution is required before any Verified compatibility claim.
