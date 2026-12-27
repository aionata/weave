# Automation-Test Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an installed-capable `weave.quality.automation-test` workflow that validates scope, generates Playwright tests, gates visible manual authentication, executes real Chromium tests, and emits evidence-backed reports.

**Architecture:** A Forge workflow contains a Node runner and focused modules for scope validation, runtime resolution, suite generation, browser authentication, execution, and reporting. The owner explicitly selected generated loopback-only execution as the authoritative safety decision. Existing Playwright configurations and specs are references only and are never executed; generated suites stay in the output unless project writes are explicitly approved.

**Tech Stack:** Node.js 20.19+, Python 3 for surrounding workflow conventions, TypeScript 5.9.3 for repository tests, `@playwright/test` 1.66.0, system Chromium/Brave.

## Global Constraints

- Work on the local `v0.1.1` branch; do not change release metadata or create tags.
- Do not commit, push, publish, or distribute without separate explicit authorization.
- Manual actions are limited to login, MFA, CAPTCHA, and test-account selection.
- Never accept, print, or log passwords, MFA codes, session tokens, or storage-state contents.
- Payments, submissions, purchases, deletion, and other external writes are excluded.
- Delete browser storage state and temporary profiles in `finally` cleanup.
- Host compatibility remains Untested; browser execution is not AI-host qualification.
- Linux and Windows remain unqualified until executed.
- Generated project writes require a one-time approval token and exclusive file creation.

---

## File map

- `packages/validator/package.json` and `package-lock.json`: declare `@playwright/test` 1.66.0.
- `forge/workflows/automation-test/scripts/lib/scope.mjs`: scope schema checks and analysis.
- `forge/workflows/automation-test/scripts/lib/runtime.mjs`: Playwright and Chromium resolution.
- `forge/workflows/automation-test/scripts/lib/suite.mjs`: existing-suite detection and generated tests.
- `forge/workflows/automation-test/scripts/lib/browser.mjs`: manual authentication and Playwright execution.
- `forge/workflows/automation-test/scripts/lib/evidence.mjs`: JSON/Markdown reports and success rules.
- `forge/workflows/automation-test/scripts/run-workflow.mjs`: CLI orchestration and cleanup.
- `forge/workflows/automation-test/capability.json`: dependencies, stages, approval gate, outputs, and safety.
- `forge/workflows/automation-test/WORKFLOW.md`: host-facing procedure.
- `forge/workflows/automation-test/examples/scope.json`: synthetic scope.
- `forge/workflows/automation-test/examples/workflow.md`: example invocation.
- `forge/workflows/automation-test/tests/scenarios.json`: canonical success/failure scenarios.
- `tests/forge/automation-test.test.ts`: real browser and installed-output acceptance coverage.

### Task 1: Dependency and scope contract

**Files:**
- Modify: `packages/validator/package.json`
- Modify: `packages/validator/package-lock.json`
- Create: `forge/workflows/automation-test/scripts/lib/scope.mjs`
- Test: `tests/forge/automation-test.test.ts`

**Interfaces:**
- Produces: `validateScope(scope: object): { project: string, baseUrl: string, output: { approved: true, overwrite: false }, evidence: { screenshot: true, domSnapshot: true }, cases: Array<object> }`; both constraint objects are required and included in canonical scope hashing.
- Produces: `analyseScope(scope: object, suiteMode: string): object` with `scopeHash`, `caseCount`, `assertionCount`, `manualActions`, and `projectWriteToken`.

- [ ] **Step 1: Add the locked runtime dependency**

Run:

```sh
npm --prefix packages/validator install @playwright/test@1.66.0 --save-exact --ignore-scripts
```

Expected: `package.json` contains `"@playwright/test": "1.66.0"` and the lockfile updates without adding browser-download scripts.

- [ ] **Step 2: Write failing scope tests**

```ts
import { analyseScope, validateScope } from "../../forge/workflows/automation-test/scripts/lib/scope.mjs";

test("validates scoped browser cases and produces deterministic analysis", () => {
    const scope = validateScope({
        schemaVersion: "weave.automation-test.scope/v1",
        project: "synthetic",
        baseUrl: "http://127.0.0.1:3000",
        output: { approved: true, overwrite: false },
        evidence: { screenshot: true, domSnapshot: true },
        cases: [{ id: "home", description: "Verify home", path: "/", steps: [{ action: "expectText", selector: "h1", value: "Synthetic Home" }] }],
    });
    assert.equal(scope.cases.length, 1);
    const one = analyseScope(scope, "generated");
    const two = analyseScope(scope, "generated");
    assert.equal(one.scopeHash, two.scopeHash);
    assert.equal(one.assertionCount, 1);
    assert.equal(one.projectWriteToken.length, 32);
});

test("rejects duplicate cases and secret-like fill values", () => {
    assert.throws(() => validateScope({ project: "synthetic", baseUrl: "http://localhost:3000", cases: [
        { id: "same", path: "/", steps: [{ action: "expectText", selector: "h1", value: "Home" }] },
        { id: "same", path: "/", steps: [{ action: "expectText", selector: "h1", value: "Home" }] },
    ] }), /duplicate/i);
    assert.throws(() => validateScope({ project: "synthetic", baseUrl: "http://localhost:3000", cases: [
        { id: "login", path: "/", steps: [{ action: "fill", selector: "#password", value: "password=secret" }] },
    ] }), /sensitive|secret|password/i });
});
```

- [ ] **Step 3: Verify the tests fail**

Run:

```sh
npm --prefix packages/validator run build
node --test packages/validator/dist/tests/forge/automation-test.test.js
```

Expected: FAIL because `scope.mjs` does not exist.

- [ ] **Step 4: Implement scope validation and analysis**

```js
import { createHash, randomBytes } from "node:crypto";

const ACTIONS = new Set(["goto", "click", "fill", "select", "wait", "expectText", "expectVisible"]);
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export function validateScope(scope) {
    if (!scope || typeof scope !== "object") throw new Error("Scope must be an object");
    if (typeof scope.project !== "string" || !scope.project.trim()) throw new Error("Scope project is required");
    const url = new URL(scope.baseUrl);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error("Scope baseUrl must use HTTP or HTTPS");
    if (!Array.isArray(scope.cases) || scope.cases.length === 0) throw new Error("Scope requires at least one case");
    const ids = new Set();
    for (const item of scope.cases) {
        if (!ID.test(item.id)) throw new Error(`Invalid case id: ${item.id}`);
        if (ids.has(item.id)) throw new Error(`Duplicate case id: ${item.id}`);
        ids.add(item.id);
        if (typeof item.path !== "string" || !item.path.startsWith("/") || item.path.includes("..")) throw new Error(`Unsafe case path: ${item.id}`);
        if (!Array.isArray(item.steps) || item.steps.length === 0) throw new Error(`Case has no steps: ${item.id}`);
        if (!item.steps.some(step => ["expectText", "expectVisible"].includes(step.action))) throw new Error(`Case requires an assertion: ${item.id}`);
        for (const step of item.steps) {
            if (!ACTIONS.has(step.action)) throw new Error(`Unsupported action in ${item.id}: ${step.action}`);
            if (["fill", "select", "expectText"].includes(step.action) && typeof step.value !== "string") throw new Error(`Step value is required in ${item.id}`);
            if (step.action === "fill" && /password|passwd|secret|token|api[_-]?key/i.test(`${step.selector} ${step.value}`)) throw new Error(`Sensitive fill values are forbidden: ${item.id}`);
            if (step.action === "wait" && (!Number.isFinite(step.milliseconds) || step.milliseconds < 0 || step.milliseconds > 30000)) throw new Error(`Invalid wait in ${item.id}`);
        }
    }
    return { project: scope.project, baseUrl: scope.baseUrl, cases: scope.cases, manualAuthentication: scope.manualAuthentication ?? null };
}

export function analyseScope(scope, suiteMode) {
    const canonical = JSON.stringify(scope);
    return {
        schemaVersion: "weave.automation-test.scope-analysis/v1",
        scopeHash: createHash("sha256").update(canonical).digest("hex"),
        suiteMode,
        caseCount: scope.cases.length,
        assertionCount: scope.cases.flatMap(item => item.steps).filter(step => ["expectText", "expectVisible"].includes(step.action)).length,
        manualActions: scope.manualAuthentication ? ["authentication"] : [],
        projectWriteToken: randomBytes(16).toString("hex"),
    };
}
```

- [ ] **Step 5: Run focused tests**

Run the commands from Step 3. Expected: PASS for scope cases; other test-file cases may be added only by later tasks.

### Task 2: Runtime and Chromium resolution

**Files:**
- Create: `forge/workflows/automation-test/scripts/lib/runtime.mjs`
- Test: `tests/forge/automation-test.test.ts`

**Interfaces:**
- Produces: `resolveRuntime(runtimeRoot: string): { require: Function, playwrightPath: string, modulePath: string }`.
- Produces: `resolveChromium(explicitPath?: string): { executablePath: string, version: string }`.

- [ ] **Step 1: Write failing runtime tests**

```ts
import { resolveChromium, resolveRuntime } from "../../forge/workflows/automation-test/scripts/lib/runtime.mjs";

test("resolves consumer Playwright and the configured Chromium", () => {
    const runtime = resolveRuntime(resolve(root, "packages/validator/.."));
    assert.ok(runtime.playwrightPath.endsWith("playwright"));
    const browser = resolveChromium(process.env.CHROMIUM_PATH);
    assert.ok(browser.executablePath.length > 0);
    assert.match(browser.version, /\d+/);
});

test("rejects a missing browser explicitly", () => {
    assert.throws(() => resolveChromium("/definitely/missing/chromium"), /CHROMIUM_PATH|not found|executable/i);
});
```

- [ ] **Step 2: Implement runtime resolution**

```js
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

export function resolveRuntime(runtimeRoot) {
    if (!runtimeRoot) throw new Error("WEAVE_RUNTIME_ROOT is required for installed automation-test execution");
    const manifest = resolve(runtimeRoot, "packages/validator/package.json");
    const localRequire = createRequire(manifest);
    let modulePath;
    try { modulePath = localRequire.resolve("@playwright/test"); }
    catch { throw new Error(`Missing @playwright/test under ${runtimeRoot}; run npm --prefix packages/validator ci --ignore-scripts`); }
    const playwrightPath = resolve(runtimeRoot, "packages/validator/node_modules/.bin/playwright");
    if (!existsSync(playwrightPath)) throw new Error(`Playwright CLI is missing: ${playwrightPath}`);
    return { require: localRequire, playwrightPath, modulePath };
}

export function resolveChromium(explicitPath) {
    const candidates = [explicitPath, process.env.CHROMIUM_PATH,
        "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"].filter(Boolean);
    const executablePath = candidates.find(path => existsSync(path));
    if (!executablePath) throw new Error("Chromium executable not found; set CHROMIUM_PATH");
    const result = spawnSync(executablePath, ["--version"], { encoding: "utf8" });
    if (result.status !== 0) throw new Error(`Chromium is not executable: ${executablePath}`);
    return { executablePath, version: (result.stdout || result.stderr).trim() };
}
```

- [ ] **Step 3: Run focused tests**

Expected: PASS using `/Applications/Brave Browser.app/Contents/MacOS/Brave Browser` or `CHROMIUM_PATH`.

### Task 3: Existing suites and generated tests

**Files:**
- Create: `forge/workflows/automation-test/scripts/lib/suite.mjs`
- Test: `tests/forge/automation-test.test.ts`

**Interfaces:**
- Produces: `detectSuite(projectRoot?: string): { mode: "existing", configPath: string } | { mode: "generated", configPath: null }`.
- Produces: `generateSuite(scope, output, modulePath): { configPath: string, testDir: string, files: string[] }`.
- Produces: `writeSuiteToProject(files, projectRoot, token, expectedToken): void`.

- [ ] **Step 1: Write failing generation tests**

```ts
test("generates a Playwright suite without modifying the project", () => {
    const scope = validateScope({ project: "synthetic", baseUrl: "http://127.0.0.1:3000", cases: [
        { id: "home", path: "/", steps: [{ action: "expectText", selector: "h1", value: "Synthetic Home" }] },
    ] });
    const generated = generateSuite(scope, outputDirectory, "/runtime/node_modules/@playwright/test/index.js");
    assert.ok(existsSync(generated.configPath));
    assert.match(readFileSync(generated.files[0], "utf8"), /Synthetic Home/);
});

test("rejects project writes without the exact approval token", () => {
    assert.throws(() => writeSuiteToProject(["generated/home.spec.cjs"], projectDirectory, "wrong", "expected"), /approval|token/i);
});
```

- [ ] **Step 2: Implement detection and exclusive generation**

Use `existsSync` to detect `playwright.config.ts`, `playwright.config.js`, `playwright.config.mjs`, or `playwright.config.cjs` under `projectRoot`. Generate one `.spec.cjs` per case and one `playwright.config.cjs`. Every generated test imports with:

```js
const { test, expect } = require(process.env.WEAVE_PLAYWRIGHT_MODULE);
```

Implement a generated step executor with this exact action mapping:

```js
const { expect } = require(process.env.WEAVE_PLAYWRIGHT_MODULE);

async function executeStep(page, step) {
    if (step.action === "goto") await page.goto(step.path);
    else if (step.action === "click") await page.locator(step.selector).click();
    else if (step.action === "fill") await page.locator(step.selector).fill(step.value);
    else if (step.action === "select") await page.locator(step.selector).selectOption(step.value);
    else if (step.action === "wait") await page.waitForTimeout(step.milliseconds);
    else if (step.action === "expectText") await expect(page.locator(step.selector)).toContainText(step.value);
    else if (step.action === "expectVisible") await expect(page.locator(step.selector)).toBeVisible();
    else throw new Error(`Unsupported action: ${step.action}`);
}

module.exports = { executeStep };
```

Write generated files with `writeFileSync(path, content, { flag: "wx" })`. For project writes, compare tokens before creating `tests/weave-automation/` and use exclusive creation for every destination.

- [ ] **Step 3: Run focused tests**

Expected: generation and token rejection PASS; no project file exists after rejection.

### Task 4: Manual authentication and suite execution

**Files:**
- Create: `forge/workflows/automation-test/scripts/lib/browser.mjs`
- Test: `tests/forge/automation-test.test.ts`

**Interfaces:**
- Produces: `authenticate(scope, browser, runtime, output, input, token): Promise<{ confirmedAt: string } | null>`.
- Produces: `runSuite(options): Promise<{ exit: number, report: object, stdout: string, stderr: string }>`.

- [ ] **Step 1: Write a failing asynchronous pause test**

Spawn `run-workflow.mjs` against a scope containing `manualAuthentication`. Wait for `awaiting-human.json`, send an incorrect token, and assert nonzero exit with no `validation.json`. Repeat with the exact token and assert the browser tests execute.

The scope fixture is:

```json
{
  "project": "synthetic",
  "baseUrl": "http://127.0.0.1:3000",
  "manualAuthentication": {"instructions": "Confirm the synthetic test account; no credentials are required"},
  "cases": [{"id": "home", "path": "/", "steps": [{"action": "expectText", "selector": "h1", "value": "Synthetic Home"}]}]
}
```

- [ ] **Step 2: Implement manual authentication**

Use `runtime.require("@playwright/test").chromium.launchPersistentContext` with a profile under the output and visible mode for manual authentication. Reject manual authentication combined with `--headless` before browser launch. Install the shared request, WebSocket, and service-worker policy before navigating to `scope.baseUrl`, write `awaiting-human.json` without secrets, print the token, and read one line from standard input. On mismatch, throw `Error("Manual authentication was not confirmed")`. Pass the abort signal into authentication, close confirmation input and context on interruption, and check interruption before project writes and after awaited operations. On success, save `storageState` with mode `0600`, close the authentication context, perform a final policy check, and return only the confirmation timestamp.

- [ ] **Step 3: Implement Playwright execution**

Spawn `runtime.playwrightPath` with argument vectors, never shell strings:

```js
const args = ["test", "--config", configPath, "--reporter=json"];
const result = spawnSync(playwrightPath, args, {
    encoding: "utf8",
    env: { ...process.env, WEAVE_PLAYWRIGHT_MODULE: modulePath, WEAVE_EVIDENCE_DIR: evidenceDir },
});
if (!result.stdout) throw new Error(`Playwright produced no JSON report: ${result.stderr}`);
return { exit: result.status ?? 1, report: JSON.parse(result.stdout), stdout: result.stdout, stderr: result.stderr };
```

Pass the storage-state path to generated configuration through `WEAVE_STORAGE_STATE`, but never include its contents in logs. Delete state/profile in the caller's `finally` block.

- [ ] **Step 4: Run real browser tests**

Expected: wrong token blocks execution; correct token runs Brave/Chromium and leaves no storage-state file.

### Task 5: Evidence, reports, and failure integrity

**Files:**
- Create: `forge/workflows/automation-test/scripts/lib/evidence.mjs`
- Create: `forge/workflows/automation-test/scripts/run-workflow.mjs`
- Test: `tests/forge/automation-test.test.ts`

**Interfaces:**
- Produces: `writeReports(options): { status: string, passed: boolean }`.
- Produces CLI: `node run-workflow.mjs --scope <path> --out <empty-dir> --runtime-root <path> [--headless] [--project-root <path> --approve-project-write <token>]`.

- [ ] **Step 1: Write failing report tests**

```ts
test("never reports completion when a required case fails", () => {
    const result = runAutomation(scopeWithMissingText, outputDirectory, { headless: true });
    assert.notEqual(result.status, 0);
    const validation = JSON.parse(readFileSync(join(outputDirectory, "validation.json"), "utf8"));
    assert.equal(validation.status, "AUTOMATION_TEST_FAILED");
    assert.equal(validation.approval.status, "pending");
    assert.equal(existsSync(join(outputDirectory, "RUN_COMPLETE")), false);
    assert.ok(readFileSync(join(outputDirectory, "TEST_REPORT.md"), "utf8").includes("failed"));
});
```

- [ ] **Step 2: Implement report generation**

Map Playwright JSON results by scoped case ID. Every case entry contains `id`, `scopeHash`, `expected`, `actual`, `steps`, `consoleErrors`, `pageErrors`, `screenshot`, `domSnapshot`, `startedAt`, `finishedAt`, and `durationMilliseconds`. Missing results are failures.

Write `validation.json` with:

```js
const passed = cases.length === scope.cases.length && cases.every(item => item.passed);
const validation = {
    schemaVersion: "weave.workflow.execution/v1",
    workflowId: "automation-test",
    status: passed ? "AUTOMATION_TEST_COMPLETE_NOT_PRODUCTION_CERTIFIED" : "AUTOMATION_TEST_FAILED",
    scopeHash: analysis.scopeHash,
    cases,
    manualAuthenticationConfirmed: Boolean(authentication),
    productionReadiness: false,
    compatibility: ["claude-code", "codex", "kimi-code"].map(host => ({ host, status: "Untested" })),
    approval: { status: "pending", inferred: false },
};
```

Write a Markdown table and a detailed section for every case, including failed expected/actual values and evidence links. Create `RUN_COMPLETE` only when `passed` is true.

- [ ] **Step 3: Implement orchestration and cleanup**

Validate scope, output emptiness, runtime, and browser before creating evidence. Detect an existing suite only as a reference, always generate the scoped suite, optionally authenticate in visible mode, execute with asynchronous child handling, write reports, and return exit 0 only for complete success. Always remove storage state and temporary browser profiles through idempotent cleanup in `finally` and explicit SIGINT/SIGTERM handlers. Reject an existing nonempty or symlinked output before browser launch.

- [ ] **Step 4: Run success and failure tests**

Expected: complete runs include DOM/screenshots and `RUN_COMPLETE`; failed runs include a detailed failure report and no completion marker.

### Task 6: Canonical workflow and installed acceptance

**Files:**
- Create: `forge/workflows/automation-test/capability.json`
- Create: `forge/workflows/automation-test/WORKFLOW.md`
- Create: `forge/workflows/automation-test/examples/scope.json`
- Create: `forge/workflows/automation-test/examples/workflow.md`
- Create: `forge/workflows/automation-test/tests/scenarios.json`
- Test: `tests/forge/automation-test.test.ts`

**Interfaces:**
- Capability ID: `weave.quality.automation-test`, version `1.0.0`, edition `FORGE`.
- Required capability dependency: `weave.quality.qa-plan` `>=1.0.0 <2.0.0`.

- [ ] **Step 1: Add manifest stages and safety**

Define required stages `analyse-scope` using `weave.quality.qa-plan`, `prepare-browser-suite` using `weave.quality.qa-plan`, `manual-authentication` as an approval stage, `execute-browser-tests` using `weave.quality.qa-plan`, and `record-test-evidence` using `weave.quality.qa-plan`. The approval gate requires decision `Confirm only manual authentication or authorization is complete` and evidence `awaiting-human.json`.

Declare outputs `scope-analysis.json`, `test-report.json`, `TEST_REPORT.md`, and `validation.json`. Declare recovery artifacts `scope-analysis.json` and `awaiting-human.json`. Set host compatibility to Untested and provenance to WEAVE-original. State that browser binaries, Playwright, and manual authentication are preconditions.

- [ ] **Step 2: Document the exact invocation**

```sh
WEAVE_RUNTIME_ROOT=/tmp/weave-consumer \
CHROMIUM_PATH='/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' \
node weave/workflows/automation-test/scripts/run-workflow.mjs \
  --scope weave/workflows/automation-test/examples/scope.json \
  --out /tmp/automation-test-output \
  --runtime-root /tmp/weave-consumer \
  --headless
```

Document visible manual-authentication mode, output-only suite generation, token-approved project writes, failure reports, and secret cleanup.

- [ ] **Step 3: Add installed-output acceptance**

Install `weave.quality.automation-test` through the canonical CLI into a disposable target. Copy only installed output, execute it with `WEAVE_RUNTIME_ROOT` pointing to the extracted candidate consumer, and deny source-checkout reads. Assert complete scope evidence, dependency closure, report correctness, and no stored session state.

- [ ] **Step 4: Regenerate and validate**

Run:

```sh
node core/scripts/build-registry.mjs
node packages/validator/dist/packages/registry/src/cli.js
node packages/validator/dist/packages/validator/src/cli.js
```

Expected: the new workflow validates and appears once with its required dependency closure.

### Task 7: Full regression and evidence

**Files:**
- Modify only files required by observed failures in `tests/forge/automation-test.test.ts` or the new workflow modules.

- [ ] **Step 1: Run focused and release tests**

```sh
node --test packages/validator/dist/tests/forge/automation-test.test.js
node --test packages/validator/dist/tests/release/internal-release.test.js packages/validator/dist/tests/release/release.test.js
```

Expected: all new workflow, packaging, generator, and consumer tests PASS with zero skips unless Chromium is explicitly unavailable; unavailable browser execution must be reported as unqualified, not passed.

- [ ] **Step 2: Run approved-phase regressions**

Run the established Phase 1 79-test command, Phase 2A 47-test command, Phase 2B 7-test command, Phase 2C 13-test command, and strict build:

```sh
npm --prefix packages/validator run build
```

Expected: existing counts pass plus the new workflow tests.

- [ ] **Step 3: Run the complete suite**

```sh
npm --prefix packages/validator test
```

Record actual tests, pass/fail/cancelled/skipped counts, browser version, platform, generated evidence paths, and cleanup verification. Do not claim AI-host compatibility or production certification.

- [ ] **Step 4: Review scope and stop**

Run `git status --short` and inspect the diff. Only the dependency files, new workflow, new tests, generated registry/catalog changes, and required documentation may differ. Remove disposable browser profiles, state files, screenshots outside approved evidence directories, and local servers. Stop without committing, tagging, pushing, or distributing unless separately authorized.
