# Automation-test workflow design

## Scope

Implement a new Forge workflow, `weave.quality.automation-test`, on the local `v0.1.1` branch. Do not change release metadata, create a tag, push, publish, or distribute a candidate as part of this feature.

The workflow analyses a controlled browser-testing scope, generates a scoped Playwright suite, performs optional visible manual authentication, executes scripted browser interactions, records evidence for every scoped case, and produces a detailed report.

## Architecture

Canonical content lives under `forge/workflows/automation-test/` and follows the existing workflow manifest, instruction, scenario, example, and deterministic-runner conventions.

The Node runner uses `@playwright/test`, added as an explicit WEAVE runtime dependency. It uses a user-supplied Chromium executable through `CHROMIUM_PATH` or supported platform detection. It does not download a browser implicitly.

Installed execution resolves the runtime through `WEAVE_RUNTIME_ROOT`, which identifies the consumer WEAVE root containing `packages/validator/node_modules`. The runner must not resolve code through the original source checkout. Missing runtime or browser dependencies produce actionable errors before test execution.

The owner explicitly selected generated loopback-only execution as the authoritative safety decision. Existing Playwright configurations are detected only as references; their configuration, specs, fixtures, and arbitrary project code are never executed. Every run generates standard Playwright tests from the validated scope under the workflow output, even when an existing suite is detected. Other frameworks are not converted in this increment.

## Scope and suite generation

The JSON scope contains:

- Schema version, project name, base URL, required `output: { "approved": true, "overwrite": false }`, and required `evidence: { "screenshot": true, "domSnapshot": true }` constraints, all included in canonical normalization and scope hashing.
- Test cases with stable IDs, descriptions, paths, and required scripted steps.
- Supported actions for navigation, clicking, filling non-sensitive test data, selecting, waiting, and text/visibility assertions.
- Optional non-sensitive manual-authentication instructions for login, CAPTCHA, or test-account selection. Credentials, MFA/OTP codes, session tokens, and storage-state values are forbidden in every input, including instructions.
- Screenshot and evidence expectations for every required case.

The runner validates unique IDs, supported actions, safe output paths, non-sensitive fill values, and required assertions. It writes `scope-analysis.json` containing the scope hash, case/assertion counts, detected suite mode, and approval requirements.

Generated tests use Playwright's standard test format. They remain under the output by default. Writing them into a project requires the project-root option and an exact one-time approval token from the scope analysis. Existing files are never overwritten silently.

## Manual authentication and secret handling

Manual actions are limited to authentication and authorization. Payments, submissions, deletion, purchases, and other external writes are excluded.

When manual authentication is required, the runner launches visible Chromium and displays the scope instructions plus a generated one-time confirmation token. Testing resumes only after the exact token is supplied through standard input. EOF, timeout, rejection, or an incorrect token produces no completion marker.

After confirmation, the runner saves browser storage state to a private temporary file with restricted permissions. Once `storageState` resolves, it closes the authentication context and performs a final policy check before returning confirmation. Abort signals close confirmation input and the context, and interruption is checked before project writes and after awaited operations. The test configuration uses that state for the run. The state file and temporary browser profile are deleted through idempotent `finally` and signal cleanup whether the run passes, fails, or is interrupted. Their contents and paths are excluded from reports and evidence summaries.

## Execution and evidence

The runner executes only the generated scoped suite with the selected Chromium browser and authenticated state when applicable. Each required scope case records:

- Case ID, description, and scope-hash binding.
- Executed steps and actual outcomes.
- Assertion expectations and observed values.
- Browser exit status, console errors, and page errors.
- DOM snapshot and screenshot paths.
- Start time, end time, and duration.

The output contains `test-report.json`, `TEST_REPORT.md`, `validation.json`, scope analysis, generated suite files when applicable, and per-case evidence.

`AUTOMATION_TEST_COMPLETE_NOT_PRODUCTION_CERTIFIED` is emitted only when every required case and assertion passed. Failed or missing cases produce a failure report and nonzero exit. Waiting for a human produces an explicit awaiting-action artifact without a completion marker. Partial execution is never reported as success.

Output directories cannot be overwritten. Failures preserve useful evidence without claiming success.

## Safety and compatibility

The workflow performs no deployment, payment, submission, deletion, purchase, or unrestricted external write. Project suite writes require explicit token approval. Manual credentials are never accepted as workflow inputs or logged.

Browser execution does not qualify Claude Code, Codex, Kimi Code, or any AI-host runtime. Host compatibility remains Untested. Linux and Windows remain unqualified until actually tested.

## Validation

Use a local synthetic web application and the installed Brave/Chromium browser for real headless tests. Cover:

- Scope validation and analysis.
- Existing-suite detection and generated-suite creation.
- Navigation, clicking, filling, selection, waiting, and assertions.
- Manual-authentication pause, wrong-token rejection, correct-token continuation, and secret cleanup.
- Missing browser, missing Playwright runtime, invalid scope, and failed assertions.
- No partial success and output overwrite protection.
- Default output generation and token-approved project writes.
- Copied installed-output execution using consumer dependencies without source-checkout access.
- Complete and failed report contents, per-case DOM/screenshots, and absence of stored session state.

Run focused workflow tests, installed-output acceptance tests, existing Phase 1–2D regressions, strict TypeScript builds, and the full repository suite. Record actual counts and skipped scenarios without upgrading host compatibility.
