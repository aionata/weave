# Automation test

## Trigger

Use when a loopback synthetic-app scope identifies explicit cases, safe scripted steps, and required assertions. Do not use non-loopback targets, credentials in scope, sensitive fill values, unsafe navigation, unapproved project writes, or browser actions that submit, purchase, delete, deploy, or otherwise perform external writes.

## Inputs

- `scope`: JSON project, base URL, cases, steps, assertions, and optional non-sensitive manual-authentication instructions; see `examples/scope.json`.
- `scope.output`: required `{ "approved": true, "overwrite": false }`, explicitly approving creation only with no overwrite semantics.
- `scope.evidence`: required `{ "screenshot": true, "domSnapshot": true }`, requiring both evidence types for every case.
- `output-root`: approved empty directory supplied through `--out`; it must agree with the scope's no-overwrite constraint.
- `runtime-root`: consumer WEAVE root supplied through `--runtime-root` and `WEAVE_RUNTIME_ROOT`, containing `packages/validator/node_modules`.
- `project-root`: optional existing Playwright project to detect only as a reference, or separately approved generated-suite destination. Existing configurations and specs are never executed.
- `approve-project-write`: optional exact one-time token from `scope-analysis.json`; valid only with `project-root`.

## Preconditions

Install Node.js, the locked Playwright `@playwright/test` runtime, and a compatible Chromium or Brave browser binary. The runner does not download browser binaries implicitly. Set `CHROMIUM_PATH` when automatic detection is unsuitable. Use only loopback synthetic apps, approved non-sensitive data, and an empty output directory. Any requested manual authentication requires an available human at a visible browser.

## Ordered stages

```mermaid
flowchart LR
    input(["Validated scope"])
    stage_0_analyse_scope["analyse-scope"]
    stage_1_prepare_browser_suite["prepare-browser-suite"]
    stage_2_manual_authentication{"manual-authentication"}
    stage_3_execute_browser_tests["execute-browser-tests"]
    stage_4_record_test_evidence["record-test-evidence"]
    output(["Reports and evidence"])
    hold["Failed or awaiting human: no completion marker"]

    input --> stage_0_analyse_scope
    stage_0_analyse_scope --> stage_1_prepare_browser_suite
    stage_1_prepare_browser_suite --> stage_2_manual_authentication
    stage_2_manual_authentication --> stage_3_execute_browser_tests
    stage_2_manual_authentication -.->|Rejected or not signed off| hold
    stage_3_execute_browser_tests --> stage_4_record_test_evidence
    stage_4_record_test_evidence --> output
    stage_3_execute_browser_tests -.->|Failed| hold
```

1. `analyse-scope`: validate the scope and write its hash, case/assertion counts, suite mode, and project-write token to `scope-analysis.json`.
2. `prepare-browser-suite`: detect an existing Playwright configuration only as a reference, then generate reviewed scoped tests under the output. Existing configurations and specs are not executed.
3. `manual-authentication`: when requested, wait for visible human authentication or authorization and exact confirmation; otherwise continue without authentication.
4. `execute-browser-tests`: run Playwright with the selected browser and temporary authenticated state when applicable.
5. `record-test-evidence`: write per-case evidence, `test-report.json`, `TEST_REPORT.md`, and `validation.json`; create `RUN_COMPLETE` only when every scoped case and assertion passes.

Run the installed workflow from its consumer root with this exact invocation:

```sh
WEAVE_RUNTIME_ROOT=/tmp/weave-consumer \
CHROMIUM_PATH='/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' \
node weave/workflows/automation-test/scripts/run-workflow.mjs \
  --scope weave/workflows/automation-test/examples/scope.json \
  --out /tmp/automation-test-output \
  --runtime-root /tmp/weave-consumer \
  --headless
```

Generated suites use output-only generation by default and do not modify the project. To detect an existing suite only as a reference or prepare a project-write handoff, add `--project-root /approved/project`; the existing configuration and specs are not executed. To write generated files under `tests/weave-automation`, rerun the same scope with `--project-root /approved/project --approve-project-write TOKEN`, where `TOKEN` exactly matches the unused, scope-bound one-time approval token in the first run's `scope-analysis.json`. Approval is bound to the canonical project root, and symlinked or non-contained destinations are rejected before approval is consumed. Existing files are never overwritten and a consumed, cross-project, or changed-scope token is rejected. Generated and manual-authentication contexts share request and WebSocket policy: every non-loopback request or WebSocket is rejected, and mutating methods are rejected outside the exact scoped synthetic origin. Service workers are blocked, and a blocked or delayed policy violation is recorded as structured case evidence and fails the workflow.

For visible manual-authentication mode, omit `--headless` and provide `manualAuthentication.instructions` in the scope. The runner displays instructions and a generated confirmation token, then waits on standard input. Enter that exact token only after completing authentication or authorization. EOF, timeout, rejection, or a wrong token stops execution without a completion marker.

## Approval gates

The `manual-authentication` gate requires decision `Confirm only manual authentication or authorization is complete` and evidence `awaiting-human.json`. It permits only manual authentication or authorization, not payments, submissions, deletion, purchases, deployment, or other external writes. Waiting, silence, or browser execution never implies approval. Project suite writes require the separate exact one-time approval token.

## Failure handling

- Invalid scope, missing Playwright runtime, or missing browser: stop with an actionable error before test execution.
- Nonempty output: refuse the run and preserve existing content.
- Failed assertion, Playwright process failure, missing case, unscoped test, or incomplete evidence: write a failure report, return nonzero, and omit `RUN_COMPLETE`.
- Failed or incomplete manual confirmation: preserve `awaiting-human.json`, return nonzero, and omit validation success and completion.
- Diagnostics and reports identify expected and actual outcomes without session-state contents or paths.

## Recovery

The runner does not automatically resume and refuses nonempty output directories. Manual recovery starts by reviewing `scope-analysis.json` and `awaiting-human.json`, resolving the failed gate, and restarting in a new approved empty output directory. Unconfirmed manual authentication stays unconfirmed. Do not recover, reuse, report, or commit temporary storage state or browser profiles.

## Outputs

- `scope-analysis.json`: scope hash, suite mode, counts, manual actions, and one-time project-write token.
- `test-report.json`: actual Playwright report with storage-state fields removed.
- `TEST_REPORT.md`: human-readable status, per-case descriptions and execution exit status, expected/actual assertions, steps, browser errors, policy failures, timings, and evidence links.
- `validation.json`: scope-bound per-case results with descriptions, execution exit status, and structured policy failures, plus process diagnostics, approval not recorded, no production readiness, and Untested host compatibility.
- `evidence/`: each case's executed steps, expectations, observations, console/page errors, screenshot, DOM snapshot, timestamps, and duration.
- `RUN_COMPLETE`: emitted only for complete passing execution; failure reports never receive this marker.

## Dependencies

The required capability dependency is `weave.quality.qa-plan` `>=1.0.0 <2.0.0`. The runner requires Node.js 20 or newer and the consumer's locked Playwright 1.66.0 runtime. Installed execution resolves Playwright through `WEAVE_RUNTIME_ROOT`, never through the original source checkout. A user-supplied Chromium or Brave binary is required.

## Safety

Use only loopback synthetic apps and approved non-sensitive data, with no credential, MFA/OTP, session-token, or storage-state values in workflow inputs or manual instructions. Manual credentials are entered only by the human in the visible browser and are never logged; manual authentication combined with `--headless` is rejected before browser launch. Project writes require exact token approval. The workflow performs no external writes; generated and manual-authentication contexts block non-loopback requests and WebSockets and mutations outside the scoped origin. Storage state is written with owner-only permissions when needed; after `storageState` resolves, the authentication context closes before a final policy check can return confirmation. Abort signals close confirmation input and the context, and interruption is checked before project writes and after awaited operations. Idempotent cleanup removes the storage state and temporary browser profile in `finally` and explicit SIGINT/SIGTERM handlers, while asynchronous Playwright execution permits child termination. Every persisted report recursively redacts state/profile paths.

## Validation

Run the focused workflow tests and installed-output acceptance using a local synthetic site. Confirm complete scope evidence, required dependency closure, correct passing and failure reports, output overwrite protection, token-approved writes, manual-authentication gates, and secret cleanup. Actual browser execution is not AI-host qualification: Claude Code, Codex, and Kimi Code compatibility remains Untested until separately qualified with recorded host evidence.
