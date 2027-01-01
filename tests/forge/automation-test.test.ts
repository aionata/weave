import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { once } from "node:events";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PassThrough } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
import { test, type TestContext } from "node:test";
import { authenticate, runSuite } from "../../forge/workflows/automation-test/scripts/lib/browser.mjs";
import { writeReports } from "../../forge/workflows/automation-test/scripts/lib/evidence.mjs";
import { resolveChromium, resolveRuntime } from "../../forge/workflows/automation-test/scripts/lib/runtime.mjs";
import { analyseScope, consumeProjectWriteHandoff, issueProjectWriteHandoff, validateScope } from "../../forge/workflows/automation-test/scripts/lib/scope.mjs";
import { detectSuite, generateSuite, writeSuiteToProject } from "../../forge/workflows/automation-test/scripts/lib/suite.mjs";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const capabilityCount = JSON.parse(readFileSync(resolve(root, "registry.json"), "utf8")).capabilities.length;
const baseUrl = "http://localhost:3000";
const assertion = () => ({ action: "expectText", selector: "h1", value: "Home" });
const testChromiumPath = () => process.env.CHROMIUM_PATH ?? resolveChromium().executablePath;

function scopeWith(path: unknown = "/", steps: unknown[] = [assertion()], base: unknown = baseUrl, id: unknown = "home") {
    return {
        schemaVersion: "weave.automation-test.scope/v1",
        project: "synthetic",
        baseUrl: base,
        output: { approved: true, overwrite: false },
        evidence: { screenshot: true, domSnapshot: true },
        cases: [{ id, description: `Scoped case ${String(id)}`, path, steps }],
    };
}

function temporaryDirectory(t: TestContext, prefix: string): string {
    const directory = mkdtempSync(join(tmpdir(), prefix));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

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
    assert.match(one.projectWriteToken, /^[0-9a-f]{32}$/);
    assert.match(two.projectWriteToken, /^[0-9a-f]{32}$/);
    assert.notEqual(one.projectWriteToken, two.projectWriteToken);
    const current = scope as any;
    const reordered = validateScope({
        cases: (current.cases as any[]).map((item: any) => ({ steps: item.steps, path: item.path, description: item.description, id: item.id })),
        evidence: { domSnapshot: true, screenshot: true },
        output: { overwrite: false, approved: true },
        baseUrl: scope.baseUrl,
        project: scope.project,
        schemaVersion: current.schemaVersion,
    });
    assert.equal(analyseScope(reordered, "generated").scopeHash, one.scopeHash);
    const changed = validateScope({ ...scope, cases: [{ ...scope.cases[0], description: "Changed scoped description" }] });
    assert.notEqual(analyseScope(changed, "generated").scopeHash, one.scopeHash);
    assert.notEqual(analyseScope({ ...scope, output: { ...current.output, overwrite: true } }, "generated").scopeHash, one.scopeHash);
});

test("rejects duplicate cases and secret-like fill values", () => {
    assert.throws(() => validateScope({ schemaVersion: "weave.automation-test.scope/v1", project: "synthetic", baseUrl: "http://localhost:3000", output: { approved: true, overwrite: false }, evidence: { screenshot: true, domSnapshot: true }, cases: [
        { id: "same", description: "First", path: "/", steps: [{ action: "expectText", selector: "h1", value: "Home" }] },
        { id: "same", description: "Second", path: "/", steps: [{ action: "expectText", selector: "h1", value: "Home" }] },
    ] }), /duplicate/i);
    assert.throws(() => validateScope({ schemaVersion: "weave.automation-test.scope/v1", project: "synthetic", baseUrl: "http://localhost:3000", output: { approved: true, overwrite: false }, evidence: { screenshot: true, domSnapshot: true }, cases: [
        { id: "login", description: "Reject credentials", path: "/", steps: [{ action: "fill", selector: "#password", value: "password=secret" }] },
    ] }), /sensitive|secret|password/i);
});

test("rejects non-string base URLs and dummy credentials", () => {
    assert.throws(() => validateScope(scopeWith("/", undefined, 42)), /baseUrl.*string/i);
    assert.throws(() => validateScope(scopeWith("/", undefined, "http://dummy:password@localhost:3000")), /credentials|username|password/i);
});

test("restricts scopes to loopback synthetic apps and validates manual-authentication instructions", () => {
    for (const base of ["http://example.com", "https://192.168.1.10", "http://0.0.0.0:3000", "http://10.0.0.1:3000"]) {
        assert.throws(() => validateScope(scopeWith("/", undefined, base)), /loopback/i, base);
    }
    for (const base of ["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000"]) {
        assert.doesNotThrow(() => validateScope(scopeWith("/", undefined, base)), base);
    }
    for (const manualAuthentication of ["Confirm authentication", [], {}, { instructions: "" }, { instructions: 42 }]) {
        assert.throws(() => validateScope({ ...scopeWith(), manualAuthentication }), /manual authentication.*instructions/i);
    }
    assert.doesNotThrow(() => validateScope({ ...scopeWith(), manualAuthentication: { instructions: "Confirm synthetic authentication" } }));
});

test("rejects unsafe case and goto navigation paths", () => {
    const paths = [
        ["protocol-relative", "//example.com/home"],
        ["absolute external", "https://example.com/home"],
        ["credentialed same-origin absolute", "http://dummy:password@localhost:3000/home"],
        ["backslash", "/\\example.com/home"],
    ] as const;
    for (const [name, path] of paths) {
        assert.throws(() => validateScope(scopeWith(path)), /unsafe|origin/i, `${name} case path`);
        assert.throws(() => validateScope(scopeWith("/", [{ action: "goto", path }, assertion()])), /unsafe|origin/i, `${name} goto path`);
    }
});

test("allows approved same-origin case and goto navigation paths", () => {
    assert.doesNotThrow(() => validateScope(scopeWith("http://localhost:3000/start", [
        { action: "goto", path: "/home" },
        { action: "goto", path: "http://localhost:3000/about" },
        assertion(),
    ])));
});

test("rejects malformed scopes and steps with intentional diagnostics", () => {
    const cases: Array<[string, unknown, RegExp]> = [
        ["null scope", null, /scope must be an object/i],
        ["array scope", [], /scope must be an object/i],
        ["null case", { ...scopeWith(), cases: [null] }, /case must be an object/i],
        ["array case", { ...scopeWith(), cases: [[]] }, /case must be an object/i],
        ["numeric case id", scopeWith("/", undefined, baseUrl, 42), /invalid case id/i],
        ["array case id", scopeWith("/", undefined, baseUrl, ["home"]), /invalid case id/i],
        ["symbol case id", scopeWith("/", undefined, baseUrl, Symbol("home")), /invalid case id/i],
        ["null step", scopeWith("/", [null]), /step must be an object/i],
        ["array step", scopeWith("/", [[]]), /step must be an object/i],
        ["invalid protocol", scopeWith("/", undefined, "ftp://localhost:3000"), /HTTP or HTTPS/i],
        ["invalid action", scopeWith("/", [{ action: "submit" }, assertion()]), /unsupported action/i],
        ["non-string action", scopeWith("/", [{ action: 42 }, assertion()]), /unsupported action/i],
        ["symbol action", scopeWith("/", [{ action: Symbol("goto") }, assertion()]), /unsupported action/i],
        ["missing selector", scopeWith("/", [{ action: "click" }, assertion()]), /selector/i],
        ["numeric selector", scopeWith("/", [{ action: "click", selector: 42 }, assertion()]), /selector/i],
        ["symbol selector", scopeWith("/", [{ action: "fill", selector: Symbol("name"), value: "ordinary" }, assertion()]), /selector/i],
        ["invalid value", scopeWith("/", [{ action: "fill", selector: "#name", value: 42 }, assertion()]), /step value/i],
        ["missing assertion", scopeWith("/", [{ action: "click", selector: "button" }]), /requires an assertion/i],
        ["missing goto path", scopeWith("/", [{ action: "goto" }, assertion()]), /unsafe goto path/i],
        ["non-string goto path", scopeWith("/", [{ action: "goto", path: 42 }, assertion()]), /unsafe goto path/i],
    ];
    for (const [name, scope, expected] of cases) assert.throws(() => validateScope(scope), expected, name);
});

test("requires supported schemas and whitelists scope, case, authentication, and action fields", () => {
    const missingSchema = scopeWith() as Record<string, unknown>;
    delete missingSchema.schemaVersion;
    assert.throws(() => validateScope(missingSchema), /schemaVersion/i);
    assert.throws(() => validateScope({ ...scopeWith(), schemaVersion: "weave.automation-test.scope/v2" }), /schemaVersion/i);
    assert.throws(() => validateScope({ ...scopeWith(), credential: "forbidden" }), /field|credential/i);
    assert.throws(() => validateScope({ ...scopeWith(), cases: [{ ...scopeWith().cases[0], sessionState: "forbidden" }] }), /field|session/i);
    assert.throws(() => validateScope({ ...scopeWith(), cases: [{ ...scopeWith().cases[0], description: undefined }] }), /description/i);
    assert.throws(() => validateScope({ ...scopeWith(), manualAuthentication: { instructions: "Confirm sign-in", otp: "123456" } }), /field|otp/i);
    assert.throws(() => validateScope(scopeWith("/", [{ ...assertion(), storageState: "forbidden" }])), /field|storage/i);
    assert.throws(() => validateScope(scopeWith("/", [{ action: "goto", path: "/", unexpected: true }, assertion()])), /field|unexpected/i);
});

test("requires approved no-overwrite output and complete evidence expectations", () => {
    const scope = validateScope(scopeWith()) as any;
    assert.deepEqual(scope.output, { approved: true, overwrite: false });
    assert.deepEqual(scope.evidence, { screenshot: true, domSnapshot: true });
    const withoutOutput = scopeWith() as Record<string, unknown>;
    delete withoutOutput.output;
    assert.throws(() => validateScope(withoutOutput), /output|approved/i);
    const withoutEvidence = scopeWith() as Record<string, unknown>;
    delete withoutEvidence.evidence;
    assert.throws(() => validateScope(withoutEvidence), /evidence|screenshot|DOM/i);
    for (const output of [
        undefined,
        null,
        {},
        { approved: false, overwrite: false },
        { approved: true, overwrite: true },
        { approved: true, overwrite: false, unexpected: true },
    ]) assert.throws(() => validateScope({ ...scopeWith(), output }), /output|approved|overwrite|field/i);
    for (const evidence of [
        undefined,
        null,
        {},
        { screenshot: false, domSnapshot: true },
        { screenshot: true, domSnapshot: false },
        { screenshot: true, domSnapshot: true, unexpected: true },
    ]) assert.throws(() => validateScope({ ...scopeWith(), evidence }), /evidence|screenshot|DOM|field/i);
});

test("rejects credential, MFA, OTP, session, and storage-state values in every scoped input", () => {
    for (const selector of ["#password", "#credential", "#mfa", "#otp", "#session", "#storage-state"]) {
        assert.throws(() => validateScope(scopeWith("/", [{ action: "fill", selector, value: "sensitive-value" }, assertion()])), /sensitive|credential|mfa|otp|session|storage/i, selector);
    }
    for (const instructions of ["Use password=secret", "Enter MFA 123456", "Use OTP: 123456", "Reuse session=abc", "Use storage-state.json with token=secret"]) {
        assert.throws(() => validateScope({ ...scopeWith(), manualAuthentication: { instructions } }), /sensitive|credential|mfa|otp|session|storage/i, instructions);
    }
});

test("rejects invalid waits", () => {
    for (const milliseconds of [-1, 30001, Number.POSITIVE_INFINITY, Number.NaN, "1000", null, undefined]) {
        assert.throws(
            () => validateScope(scopeWith("/", [{ action: "wait", milliseconds }, assertion()])),
            /invalid wait/i,
            `wait: ${String(milliseconds)}`,
        );
    }
});

test("resolves consumer Playwright and the configured Chromium", () => {
    const runtime = resolveRuntime(root);
    assert.ok(runtime.playwrightPath.endsWith("playwright"));
    const browser = resolveChromium(process.env.CHROMIUM_PATH);
    assert.ok(browser.executablePath.length > 0);
    assert.match(browser.version, /\d+/);
});

test("rejects a missing browser explicitly", () => {
    assert.throws(() => resolveChromium("/definitely/missing/chromium"), /CHROMIUM_PATH|not found|executable/i);
});

test("keeps real runtime manifest, module, and CLI paths beneath WEAVE_RUNTIME_ROOT", t => {
    const work = temporaryDirectory(t, "weave-runtime-containment-");
    const escapedModule = stubRuntime(work, "escaped-module", "#!/bin/sh\nexit 0\n");
    const moduleDirectory = join(escapedModule, "packages", "validator", "node_modules", "@playwright", "test");
    const outsideModule = join(work, "outside.cjs");
    writeFileSync(outsideModule, "module.exports = {};\n");
    writeFileSync(join(moduleDirectory, "package.json"), JSON.stringify({ name: "@playwright/test", main: relative(moduleDirectory, outsideModule) }));
    assert.throws(() => resolveRuntime(escapedModule), /beneath.*WEAVE_RUNTIME_ROOT|outside.*runtime/i);

    const escapedManifest = stubRuntime(work, "escaped-manifest", "#!/bin/sh\nexit 0\n");
    const manifest = join(escapedManifest, "packages", "validator", "package.json");
    const outsideManifest = join(work, "outside-package.json");
    writeFileSync(outsideManifest, JSON.stringify({ name: "outside", type: "commonjs" }));
    rmSync(manifest);
    symlinkSync(outsideManifest, manifest);
    assert.throws(() => resolveRuntime(escapedManifest), /beneath.*WEAVE_RUNTIME_ROOT|outside.*runtime/i);

    const escapedCli = stubRuntime(work, "escaped-cli", "#!/bin/sh\nexit 0\n");
    const cli = join(escapedCli, "packages", "validator", "node_modules", ".bin", "playwright");
    const outsideCli = join(work, "outside-playwright");
    writeFileSync(outsideCli, "#!/bin/sh\nexit 0\n", { mode: 0o700 });
    rmSync(cli);
    symlinkSync(outsideCli, cli);
    assert.throws(() => resolveRuntime(escapedCli), /beneath.*WEAVE_RUNTIME_ROOT|outside.*runtime/i);
});

test("detects existing Playwright configurations and empty projects", t => {
    const projectDirectory = temporaryDirectory(t, "weave-suite-detection-");
    assert.deepEqual(detectSuite(projectDirectory), { mode: "generated", configPath: null });
    for (const extension of ["ts", "js", "mjs", "cjs"]) {
        const configPath = join(projectDirectory, `playwright.config.${extension}`);
        writeFileSync(configPath, "module.exports = {};\n", { flag: "wx" });
        assert.deepEqual(detectSuite(projectDirectory), { mode: "existing", configPath });
        rmSync(configPath);
    }
});

test("generates a Playwright suite without modifying the project", t => {
    const outputDirectory = temporaryDirectory(t, "weave-suite-generation-");
    const scope = validateScope({ schemaVersion: "weave.automation-test.scope/v1", project: "synthetic", baseUrl: "http://127.0.0.1:3000", output: { approved: true, overwrite: false }, evidence: { screenshot: true, domSnapshot: true }, cases: [
        { id: "home", description: "Verify home", path: "/", steps: [{ action: "expectText", selector: "h1", value: "Synthetic Home" }] },
    ] });
    const generated = generateSuite(scope, outputDirectory, "/runtime/node_modules/@playwright/test/index.js");
    assert.ok(existsSync(generated.configPath));
    assert.match(readFileSync(generated.files[0], "utf8"), /Synthetic Home/);
    assert.match(readFileSync(generated.files[0], "utf8"), /const \{ test, expect \} = require\(process\.env\.WEAVE_PLAYWRIGHT_MODULE\);/);
    assert.equal(generated.testDir, join(outputDirectory, "tests"));
    assert.deepEqual(detectSuite(outputDirectory), { mode: "existing", configPath: generated.configPath });
    for (const file of [generated.files[0], generated.configPath]) {
        const syntax = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
        assert.equal(syntax.status, 0, syntax.stderr);
    }
});

test("generates the exact executor action mapping", t => {
    const outputDirectory = temporaryDirectory(t, "weave-suite-actions-");
    const scope = validateScope({ schemaVersion: "weave.automation-test.scope/v1", project: "synthetic", baseUrl, output: { approved: true, overwrite: false }, evidence: { screenshot: true, domSnapshot: true }, cases: [{ id: "actions", description: "Exercise actions", path: "/", steps: [
        { action: "goto", path: "/start" },
        { action: "click", selector: "button" },
        { action: "fill", selector: "#name", value: "Ada" },
        { action: "select", selector: "#role", value: "admin" },
        { action: "wait", milliseconds: 1 },
        { action: "expectText", selector: "h1", value: "Home" },
        { action: "expectVisible", selector: "main" },
    ] }] });
    const generated = generateSuite(scope, outputDirectory, "/runtime/node_modules/@playwright/test/index.js");
    const executorPath = generated.files.find((file: string) => basename(file) === "steps.cjs");
    assert.ok(executorPath);
    const executor = readFileSync(executorPath, "utf8");
    for (const action of [
        'if (step.action === "goto") await page.goto(step.path);',
        'else if (step.action === "click") await page.locator(step.selector).click();',
        'else if (step.action === "fill") await page.locator(step.selector).fill(step.value);',
        'else if (step.action === "select") await page.locator(step.selector).selectOption(step.value);',
        'else if (step.action === "wait") await page.waitForTimeout(step.milliseconds);',
        'else if (step.action === "expectText") await expect(page.locator(step.selector)).toContainText(step.value);',
        'else if (step.action === "expectVisible") await expect(page.locator(step.selector)).toBeVisible();',
        'else throw new Error(`Unsupported action: ${step.action}`);',
    ]) assert.ok(executor.includes(action), action);
});

test("generated suites block non-loopback requests and mutations outside the scoped origin", t => {
    const outputDirectory = temporaryDirectory(t, "weave-suite-request-guard-");
    const generated = generateSuite(validateScope(scopeWith()), outputDirectory, "/runtime/node_modules/@playwright/test/index.js");
    const suite = readFileSync(generated.files[0], "utf8");
    const policyPath = generated.files.find((file: string) => basename(file) === "policy.cjs");
    assert.ok(policyPath);
    const policy = readFileSync(policyPath, "utf8");
    assert.match(suite, /applyContextPolicy\(page\.context\(\)/);
    assert.match(suite, /policyError/);
    assert.match(readFileSync(generated.configPath, "utf8"), /serviceWorkers: "block"/);
    assert.match(policy, /context\.route\("\*\*\/\*"/);
    assert.match(policy, /context\.routeWebSocket/);
    assert.match(policy, /route\.request\(\)/);
    assert.match(policy, /POST|PUT|PATCH|DELETE/);
    assert.match(policy, /route\.abort/);
    assert.match(policy, /127|localhost|\[::1\]/);
});

test("records delayed request and WebSocket policy failures after evidence capture", async t => {
    for (const variant of ["request", "websocket"] as const) {
        const output = temporaryDirectory(t, `weave-delayed-policy-${variant}-`);
        const scope = validateScope(scopeWith());
        const analysis = analyseScope(scope, "generated");
        const generated = generateSuite(scope, output, "/runtime/node_modules/@playwright/test/index.js");
        const playwrightModule = join(output, "playwright-stub.cjs");
        writeFileSync(playwrightModule, `module.exports.test = (name, fn) => { globalThis.__automationTestRun = fn; };
module.exports.expect = () => ({ toContainText: async () => {} });
`);
        const previousModule = process.env.WEAVE_PLAYWRIGHT_MODULE;
        const previousEvidence = process.env.WEAVE_EVIDENCE_DIR;
        process.env.WEAVE_PLAYWRIGHT_MODULE = playwrightModule;
        process.env.WEAVE_EVIDENCE_DIR = join(output, "evidence");
        t.after(() => {
            if (previousModule === undefined) delete process.env.WEAVE_PLAYWRIGHT_MODULE;
            else process.env.WEAVE_PLAYWRIGHT_MODULE = previousModule;
            if (previousEvidence === undefined) delete process.env.WEAVE_EVIDENCE_DIR;
            else process.env.WEAVE_EVIDENCE_DIR = previousEvidence;
            delete (globalThis as any).__automationTestRun;
        });
        createRequire(import.meta.url)(generated.files[0]);
        const run = (globalThis as any).__automationTestRun as (args: { page: unknown }) => Promise<void>;
        assert.equal(typeof run, "function");
        let requestHandler: ((route: any) => Promise<void>) | undefined;
        let webSocketHandler: ((socket: any) => Promise<void>) | undefined;
        let aborted = false;
        let webSocketClosed = false;
        const context = {
            route: async (_pattern: string, handler: (route: any) => Promise<void>) => { requestHandler = handler; },
            routeWebSocket: async (_pattern: RegExp, handler: (socket: any) => Promise<void>) => { webSocketHandler = handler; },
        };
        const page = {
            on: () => {},
            context: () => context,
            goto: async () => {},
            locator: () => ({ textContent: async () => "Home", isVisible: async () => true }),
            screenshot: async ({ path }: { path: string }) => writeFileSync(path, "synthetic png"),
            content: async () => {
                if (variant === "request") {
                    assert.ok(requestHandler);
                    await requestHandler({
                        request: () => ({ url: () => "http://leaked-user:leaked-password@192.0.2.1/path?token=leaked-query", method: () => "GET" }),
                        abort: async () => { aborted = true; },
                        continue: async () => {},
                    });
                } else {
                    assert.ok(webSocketHandler);
                    await webSocketHandler({ url: () => "ws://leaked-user:leaked-password@192.0.2.1/socket?session=leaked-query", close: async () => { webSocketClosed = true; }, connectToServer: () => ({}) });
                }
                return "<h1>Home</h1>";
            },
        };
        await assert.rejects(run({ page }), variant === "request" ? /Blocked synthetic request/ : /Blocked synthetic WebSocket/);
        assert.equal(aborted, variant === "request");
        assert.equal(webSocketClosed, variant === "websocket");
        const evidence = JSON.parse(readFileSync(join(output, "evidence", "home", "evidence.json"), "utf8"));
        assert.equal(evidence.policyFailure.kind, variant);
        const outcome = writeReports({
            output,
            scope,
            analysis,
            report: passingPlaywrightReport(),
            authentication: null,
            execution: { exit: 1, diagnostics: [] },
        });
        assert.equal(outcome.passed, false);
        const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
        assert.equal(validation.cases[0].policyFailure.kind, variant);
        assert.equal(validation.cases[0].executionExit, 1);
        assert.equal(evidence.policyFailure.url, undefined);
        assert.match(readFileSync(join(output, "TEST_REPORT.md"), "utf8"), /Policy failure/);
        for (const file of ["evidence/home/evidence.json", "test-report.json", "validation.json", "TEST_REPORT.md"]) {
            const persisted = readFileSync(join(output, file), "utf8");
            for (const secret of ["leaked-user", "leaked-password", "leaked-query"]) assert.equal(persisted.includes(secret), false, `${file} leaked ${secret}`);
        }
    }
});

test("executes all generated actions through an instrumented Playwright module and page", async t => {
    const outputDirectory = temporaryDirectory(t, "weave-suite-executor-");
    const playwrightModule = join(outputDirectory, "playwright-stub.cjs");
    writeFileSync(playwrightModule, `module.exports.expect = target => ({
    toContainText: async value => target.toContainText(value),
    toBeVisible: async () => target.toBeVisible(),
});
`);
    const generated = generateSuite(validateScope(scopeWith()), outputDirectory, "/runtime/node_modules/@playwright/test/index.js");
    const executorPath = generated.files.find((file: string) => basename(file) === "steps.cjs");
    assert.ok(executorPath);
    const previousModule = process.env.WEAVE_PLAYWRIGHT_MODULE;
    process.env.WEAVE_PLAYWRIGHT_MODULE = playwrightModule;
    t.after(() => {
        if (previousModule === undefined) delete process.env.WEAVE_PLAYWRIGHT_MODULE;
        else process.env.WEAVE_PLAYWRIGHT_MODULE = previousModule;
    });

    const calls: Array<[string, ...unknown[]]> = [];
    const page = {
        goto: async (path: string) => { calls.push(["goto", path]); },
        waitForTimeout: async (milliseconds: number) => { calls.push(["waitForTimeout", milliseconds]); },
        locator: (selector: string) => {
            calls.push(["locator", selector]);
            return {
                click: async () => { calls.push(["click"]); },
                fill: async (value: string) => { calls.push(["fill", value]); },
                selectOption: async (value: string) => { calls.push(["selectOption", value]); },
                toContainText: async (value: string) => { calls.push(["toContainText", value]); },
                toBeVisible: async () => { calls.push(["toBeVisible"]); },
            };
        },
    };
    const { executeStep } = createRequire(import.meta.url)(executorPath) as {
        executeStep: (page: unknown, step: Record<string, unknown>) => Promise<void>;
    };
    await executeStep(page, { action: "goto", path: "/start" });
    await executeStep(page, { action: "click", selector: "button" });
    await executeStep(page, { action: "fill", selector: "#name", value: "Ada" });
    await executeStep(page, { action: "select", selector: "#role", value: "admin" });
    await executeStep(page, { action: "wait", milliseconds: 1 });
    await executeStep(page, { action: "expectText", selector: "h1", value: "Home" });
    await executeStep(page, { action: "expectVisible", selector: "main" });
    assert.deepEqual(calls, [
        ["goto", "/start"],
        ["locator", "button"], ["click"],
        ["locator", "#name"], ["fill", "Ada"],
        ["locator", "#role"], ["selectOption", "admin"],
        ["waitForTimeout", 1],
        ["locator", "h1"], ["toContainText", "Home"],
        ["locator", "main"], ["toBeVisible"],
    ]);
    await assert.rejects(executeStep(page, { action: "submit" }), /Unsupported action: submit/);
});

test("rejects project writes without the exact approval token", t => {
    const projectDirectory = temporaryDirectory(t, "weave-suite-rejected-");
    assert.throws(() => writeSuiteToProject(["generated/home.spec.cjs"], projectDirectory, "wrong", "expected"), /approval|token/i);
    assert.throws(() => writeSuiteToProject(["generated/home.spec.cjs"], projectDirectory, "unissued", "unissued"), /approval|token/i);
    assert.equal(existsSync(join(projectDirectory, "tests/weave-automation/home.spec.cjs")), false);
    assert.equal(existsSync(join(projectDirectory, "tests/weave-automation")), false);
});

test("writes approved suites exclusively without overwriting existing files", t => {
    const outputDirectory = temporaryDirectory(t, "weave-suite-source-");
    const projectDirectory = temporaryDirectory(t, "weave-suite-project-");
    const scope = validateScope(scopeWith());
    const generated = generateSuite(scope, outputDirectory, "/runtime/node_modules/@playwright/test/index.js");
    assert.throws(() => generateSuite(scope, outputDirectory, "/runtime/node_modules/@playwright/test/index.js"), /EEXIST|already exists/i);

    const approval = analyseScope(scope, "generated").projectWriteToken;
    writeSuiteToProject(generated.files, projectDirectory, approval, approval);
    for (const file of generated.files) {
        assert.equal(readFileSync(join(projectDirectory, "tests/weave-automation", basename(file)), "utf8"), readFileSync(file, "utf8"));
    }
    const destination = join(projectDirectory, "tests/weave-automation", basename(generated.files[0]));
    const before = readFileSync(destination, "utf8");
    const secondApproval = analyseScope(scope, "generated").projectWriteToken;
    assert.throws(() => writeSuiteToProject(generated.files, projectDirectory, secondApproval, secondApproval), /EEXIST|already exists/i);
    assert.equal(readFileSync(destination, "utf8"), before);
});

test("consumes project-write approval before a second distinct write", t => {
    const sourceDirectory = temporaryDirectory(t, "weave-suite-token-source-");
    const firstProject = temporaryDirectory(t, "weave-suite-token-first-");
    const secondProject = temporaryDirectory(t, "weave-suite-token-second-");
    const firstSource = join(sourceDirectory, "first.spec.cjs");
    const secondSource = join(sourceDirectory, "second.spec.cjs");
    writeFileSync(firstSource, "first\n");
    writeFileSync(secondSource, "second\n");
    const approval = analyseScope(validateScope(scopeWith()), "generated").projectWriteToken;

    writeSuiteToProject([firstSource], firstProject, approval, approval);
    assert.throws(() => writeSuiteToProject([secondSource], secondProject, approval, approval), /approval|token/i);
    assert.equal(existsSync(join(secondProject, "tests")), false);
    assert.equal(existsSync(join(secondProject, "tests/weave-automation/second.spec.cjs")), false);
});

test("binds persistent approval to the canonical project root", t => {
    const work = temporaryDirectory(t, "weave-approval-project-root-");
    const firstProject = join(work, "first");
    const secondProject = join(work, "second");
    mkdirSync(firstProject);
    mkdirSync(secondProject);
    const previousStore = process.env.WEAVE_AUTOMATION_APPROVAL_ROOT;
    process.env.WEAVE_AUTOMATION_APPROVAL_ROOT = join(work, "approvals");
    t.after(() => {
        if (previousStore === undefined) delete process.env.WEAVE_AUTOMATION_APPROVAL_ROOT;
        else process.env.WEAVE_AUTOMATION_APPROVAL_ROOT = previousStore;
    });
    const analysis = analyseScope(validateScope(scopeWith()), "generated");
    issueProjectWriteHandoff(firstProject, analysis.projectWriteToken, analysis.scopeHash);
    assert.throws(() => consumeProjectWriteHandoff(secondProject, analysis.projectWriteToken, analysis.scopeHash), /project root|approval/i);
    assert.doesNotThrow(() => consumeProjectWriteHandoff(firstProject, analysis.projectWriteToken, analysis.scopeHash));

    const alias = join(work, "alias");
    symlinkSync(firstProject, alias, "dir");
    const aliased = analyseScope(validateScope(scopeWith()), "generated");
    issueProjectWriteHandoff(alias, aliased.projectWriteToken, aliased.scopeHash);
    assert.doesNotThrow(() => consumeProjectWriteHandoff(firstProject, aliased.projectWriteToken, aliased.scopeHash));
});

test("rejects symlinked project destinations before consuming persistent approval", t => {
    for (const variant of ["directory", "file"] as const) {
        const work = temporaryDirectory(t, `weave-approval-destination-${variant}-`);
        const project = join(work, "project");
        const output = join(work, "output");
        const external = join(work, "external");
        mkdirSync(project);
        mkdirSync(output);
        mkdirSync(external);
        const previousStore = process.env.WEAVE_AUTOMATION_APPROVAL_ROOT;
        process.env.WEAVE_AUTOMATION_APPROVAL_ROOT = join(work, "approvals");
        t.after(() => {
            if (previousStore === undefined) delete process.env.WEAVE_AUTOMATION_APPROVAL_ROOT;
            else process.env.WEAVE_AUTOMATION_APPROVAL_ROOT = previousStore;
        });
        const scope = validateScope(scopeWith());
        const analysis = analyseScope(scope, "generated");
        const generated = generateSuite(scope, output, "/runtime/node_modules/@playwright/test/index.js");
        issueProjectWriteHandoff(project, analysis.projectWriteToken, analysis.scopeHash);
        const testDir = join(project, "tests", "weave-automation");
        if (variant === "directory") {
            mkdirSync(join(project, "tests"));
            symlinkSync(external, testDir, "dir");
        } else {
            mkdirSync(testDir, { recursive: true });
            symlinkSync(join(external, "home.spec.cjs"), join(testDir, "home.spec.cjs"));
        }
        assert.throws(
            () => writeSuiteToProject(generated.files, project, analysis.projectWriteToken, analysis.projectWriteToken, analysis.scopeHash),
            /symlink|contained|outside/i,
            variant,
        );
        assert.equal(existsSync(join(external, "home.spec.cjs")), false, `${variant}: no outside write`);
        assert.doesNotThrow(() => consumeProjectWriteHandoff(project, analysis.projectWriteToken, analysis.scopeHash), `${variant}: approval remains available`);
    }
});

test("applies request, WebSocket, and service-worker policy before manual navigation", async t => {
    const output = temporaryDirectory(t, "weave-manual-policy-");
    const scope = { ...validateScope(scopeWith()), manualAuthentication: { instructions: "Confirm synthetic sign-in" } };
    const input = new PassThrough();
    input.end("expected-token\n");
    let requestHandler: ((route: any) => Promise<void>) | undefined;
    let webSocketHandler: ((socket: any) => Promise<void>) | undefined;
    let aborted = false;
    let webSocketClosed = false;
    let contextClosed = false;
    let stateSaved = false;
    const context = {
        route: async (_pattern: string, handler: (route: any) => Promise<void>) => { requestHandler = handler; },
        routeWebSocket: async (_pattern: RegExp, handler: (socket: any) => Promise<void>) => { webSocketHandler = handler; },
        pages: () => [{
            goto: async () => {
                assert.ok(requestHandler);
                assert.ok(webSocketHandler);
                await requestHandler({
                    request: () => ({ url: () => "http://192.0.2.1/", method: () => "GET" }),
                    abort: async () => { aborted = true; },
                    continue: async () => {},
                });
                await webSocketHandler({ url: () => "ws://192.0.2.1/socket", close: async () => { webSocketClosed = true; }, connectToServer: () => ({}) });
            },
        }],
        storageState: async () => { stateSaved = true; },
        close: async () => { contextClosed = true; },
    };
    const runtime = {
        require: () => ({
            chromium: {
                launchPersistentContext: async (_profile: string, options: Record<string, unknown>) => {
                    assert.equal(options.serviceWorkers, "block");
                    return context;
                },
            },
        }),
    };
    await assert.rejects(
        authenticate(scope, { executablePath: "unused", headless: false }, runtime, output, input, "expected-token"),
        /Blocked synthetic request/,
    );
    assert.equal(aborted, true);
    assert.equal(webSocketClosed, true);
    assert.equal(contextClosed, true);
    assert.equal(stateSaved, false);
    assertBrowserCleanup(output);
});

test("rejects policy violations during storage state after closing authentication context", async t => {
    const output = temporaryDirectory(t, "weave-storage-policy-");
    const scope = { ...validateScope(scopeWith()), manualAuthentication: { instructions: "Confirm synthetic sign-in" } };
    const input = new PassThrough();
    input.end("expected-token\n");
    const events: string[] = [];
    let requestHandler: ((route: any) => Promise<void>) | undefined;
    const context = {
        route: async (_pattern: string, handler: (route: any) => Promise<void>) => { requestHandler = handler; },
        routeWebSocket: async () => {},
        pages: () => [{ goto: async () => {} }],
        storageState: async ({ path }: { path: string }) => {
            events.push("storage");
            assert.ok(requestHandler);
            await requestHandler({
                request: () => ({ url: () => "http://192.0.2.1/", method: () => "GET" }),
                abort: async () => {},
                continue: async () => {},
            });
            writeFileSync(path, "synthetic state");
        },
        close: async () => { events.push("close"); },
    };
    const runtime = { require: () => ({ chromium: { launchPersistentContext: async () => context } }) };
    await assert.rejects(
        authenticate(scope, { executablePath: "unused", headless: false }, runtime, output, input, "expected-token"),
        /Blocked synthetic request/,
    );
    assert.deepEqual(events, ["storage", "close"]);
    assert.equal(existsSync(join(output, "RUN_COMPLETE")), false);
});

test("skips browser launch when manual authentication is not requested", async () => {
    const runtime = { require: () => { throw new Error("browser launch is not allowed"); } };
    assert.equal(await authenticate(validateScope(scopeWith()), { executablePath: "unused" }, runtime, "/unused", null, "unused"), null);
});

test("rejects missing and empty expected tokens before browser launch", async t => {
    const output = temporaryDirectory(t, "weave-browser-token-validation-");
    const scope = { ...validateScope(scopeWith()), manualAuthentication: { instructions: "Confirm synthetic authentication" } };
    let launches = 0;
    const runtime = { require: () => { launches++; throw new Error("browser launch is not allowed"); } };
    for (const token of [undefined, "", "   ", null, 42]) {
        await assert.rejects(
            authenticate(scope, { executablePath: "unused" }, runtime, output, null, token),
            /confirmation token must be a nonempty string/i,
        );
        assert.equal(launches, 0);
        assertBrowserCleanup(output);
        assert.equal(existsSync(join(output, "validation.json")), false);
    }
});

test("aborts manual authentication while awaiting human input and closes input and context", async t => {
    const output = temporaryDirectory(t, "weave-manual-abort-input-");
    const scope = { ...validateScope(scopeWith()), manualAuthentication: { instructions: "Confirm synthetic sign-in" } };
    const controller = new AbortController();
    const input = new PassThrough();
    let contextClosed = false;
    let stateSaved = false;
    const context = {
        route: async () => {},
        routeWebSocket: async () => {},
        pages: () => [{ goto: async () => {} }],
        storageState: async () => { stateSaved = true; },
        close: async () => { contextClosed = true; },
    };
    const runtime = { require: () => ({ chromium: { launchPersistentContext: async () => context } }) };
    const pending = (authenticate as any)(scope, { executablePath: "unused", headless: false }, runtime, output, input, "expected-token", 300000, controller.signal)
        .then(() => null, (error: Error) => error);
    t.after(() => {
        controller.abort();
        input.destroy();
    });
    await waitForArtifact(join(output, "awaiting-human.json"), { exitCode: null, signalCode: null } as ChildProcessWithoutNullStreams);
    controller.abort();
    const outcome = await Promise.race([pending, delay(1000).then(() => new Error("test guard expired"))]);
    assert.match(outcome.message, /interrupted|aborted/i);
    assert.equal(input.destroyed, true);
    assert.equal(contextClosed, true);
    assert.equal(stateSaved, false);
    assert.equal(existsSync(join(output, "storage-state.json")), false);
    assert.equal(existsSync(join(output, "RUN_COMPLETE")), false);
});

test("times out open confirmation input and runs context and caller cleanup", async t => {
    const output = temporaryDirectory(t, "weave-browser-timeout-");
    const scope = { ...validateScope(scopeWith()), manualAuthentication: { instructions: "Confirm synthetic authentication" } };
    const input = new PassThrough();
    let contextClosed = false;
    let stateSaved = false;
    const context = {
        route: async () => {},
        routeWebSocket: async () => {},
        pages: () => [{ goto: async () => {} }],
        close: async () => { contextClosed = true; },
        storageState: async () => { stateSaved = true; },
    };
    const runtime = { require: () => ({ chromium: { launchPersistentContext: async () => context } }) };
    const outcome = authenticate(scope, { executablePath: "unused" }, runtime, output, input, "expected-token", 25)
        .then(() => null, error => error as unknown);
    let callerFinally = false;
    try {
        const error = await Promise.race([outcome, delay(500).then(() => new Error("test guard expired"))]);
        assert.ok(error instanceof Error);
        assert.match(error.message, /Manual authentication confirmation timed out/i);
        assert.equal(contextClosed, true);
        assert.equal(stateSaved, false);
        assert.equal(existsSync(join(output, "storage-state.json")), false);
        assert.equal(existsSync(join(output, "validation.json")), false);
    } finally {
        input.end();
        await outcome;
        callerFinally = true;
        rmSync(join(output, "storage-state.json"), { force: true });
        rmSync(join(output, "browser-profile"), { recursive: true, force: true });
    }
    assert.equal(callerFinally, true);
    assertBrowserCleanup(output);
});

test("overrides inherited storage state when no authenticated state is supplied", async t => {
    const work = temporaryDirectory(t, "weave-browser-environment-");
    const cli = join(work, "playwright-stub");
    writeFileSync(cli, `#!/usr/bin/env node
console.log(JSON.stringify({ storageState: process.env.WEAVE_STORAGE_STATE }));
`);
    chmodSync(cli, 0o700);
    const previous = process.env.WEAVE_STORAGE_STATE;
    process.env.WEAVE_STORAGE_STATE = join(work, "inherited-synthetic-state.json");
    t.after(() => {
        if (previous === undefined) delete process.env.WEAVE_STORAGE_STATE;
        else process.env.WEAVE_STORAGE_STATE = previous;
    });
    const result = await runSuite({ runtime: { playwrightPath: cli, modulePath: "/unused" }, configPath: "/unused", evidenceDir: work, storageStatePath: undefined });
    assert.equal(result.exit, 0);
    assert.deepEqual(result.report, { storageState: "" });
});

test("preserves the executable diagnostic when the Playwright CLI cannot spawn", async t => {
    const work = temporaryDirectory(t, "weave-browser-spawn-error-");
    const cli = join(work, "nonexecutable-playwright");
    writeFileSync(cli, "not executable\n");
    await assert.rejects(
        runSuite({ runtime: { playwrightPath: cli, modulePath: "/unused" }, configPath: "/unused", evidenceDir: work, storageStatePath: undefined }),
        (error: NodeJS.ErrnoException) => {
            assert.equal(error.code, "EACCES");
            assert.match(error.message, /EACCES|permission denied|not executable/i);
            assert.ok(error.message.includes(cli));
            return true;
        },
    );
});

async function waitForArtifact(file: string, child: ChildProcessWithoutNullStreams): Promise<void> {
    const deadline = Date.now() + 20000;
    while (!existsSync(file)) {
        if (child.exitCode !== null || child.signalCode !== null) throw new Error("Workflow exited before awaiting human confirmation");
        if (Date.now() >= deadline) throw new Error("Timed out waiting for human confirmation");
        await delay(50);
    }
}

function assertBrowserCleanup(output: string): void {
    assert.equal(existsSync(join(output, "storage-state.json")), false);
    assert.equal(existsSync(join(output, "browser-profile")), false);
}

test("pauses for exact manual confirmation and executes Playwright with complete cleanup", { timeout: 120000 }, async t => {
    const work = temporaryDirectory(t, "weave-browser-integration-");
    const outputRoot = join(work, "outputs");
    mkdirSync(outputRoot);
    const server = createServer((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end("<!doctype html><html><body><h1>Synthetic Home</h1></body></html>");
    });
    await new Promise<void>((resolveListen, rejectListen) => {
        server.once("error", rejectListen);
        server.listen(0, "127.0.0.1", resolveListen);
    });
    t.after(() => new Promise<void>((resolveClose, rejectClose) => {
        server.close(error => error ? rejectClose(error) : resolveClose());
    }));
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const syntheticBaseUrl = `http://127.0.0.1:${address.port}`;
    const token = "synthetic-confirmation-token";
    const dist = join(root, "packages/validator/dist/forge/workflows/automation-test/scripts/lib");
    const harness = join(work, "run-workflow.mjs");
    writeFileSync(harness, `import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { authenticate, runSuite } from ${JSON.stringify(pathToFileURL(join(dist, "browser.mjs")).href)};
import { resolveChromium, resolveRuntime } from ${JSON.stringify(pathToFileURL(join(dist, "runtime.mjs")).href)};
import { generateSuite } from ${JSON.stringify(pathToFileURL(join(dist, "suite.mjs")).href)};
import { validateScope } from ${JSON.stringify(pathToFileURL(join(dist, "scope.mjs")).href)};

const args = process.argv.slice(2);
const option = name => args[args.indexOf(name) + 1];
const output = option("--out");
const storageStatePath = join(output, "storage-state.json");
const profilePath = join(output, "browser-profile");
try {
    const scope = validateScope(JSON.parse(readFileSync(option("--scope"), "utf8")));
    const runtime = resolveRuntime(option("--runtime-root"));
    const browser = { ...resolveChromium(process.env.CHROMIUM_PATH), headless: args.includes("--headless") };
    const generated = generateSuite(scope, output, runtime.modulePath);
    const evidenceDir = join(output, "evidence");
    mkdirSync(evidenceDir);
    const authentication = await authenticate(scope, browser, runtime, output, process.stdin, process.env.WEAVE_TEST_CONFIRMATION_TOKEN);
    if (!authentication) throw new Error("Manual authentication did not run");
    const storageStateMode = statSync(storageStatePath).mode & 0o777;
    const result = await runSuite({ runtime, configPath: generated.configPath, evidenceDir, storageStatePath });
    writeFileSync(join(output, "validation.json"), JSON.stringify({
        exit: result.exit,
        report: result.report,
        stdout: result.stdout,
        stderr: result.stderr,
        storageStateMode,
    }));
    process.exitCode = result.exit;
} catch (error) {
    process.exitCode = 1;
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\\n");
} finally {
    rmSync(storageStatePath, { force: true });
    rmSync(profilePath, { recursive: true, force: true });
}
`);

    async function attempt(name: string, expectedText: string, suppliedToken: string | null, options: {
        expectedToken?: string;
        waitForHuman?: boolean;
    } = {}) {
        const output = join(outputRoot, name);
        mkdirSync(output);
        const scopePath = join(work, `${name}-scope.json`);
        writeFileSync(scopePath, JSON.stringify({
            schemaVersion: "weave.automation-test.scope/v1",
            project: "synthetic",
            baseUrl: syntheticBaseUrl,
            output: { approved: true, overwrite: false },
            evidence: { screenshot: true, domSnapshot: true },
            manualAuthentication: { instructions: "Confirm the synthetic test account" },
            cases: [{ id: "home", description: "Verify the scoped page", path: "/", steps: [{ action: "expectText", selector: "h1", value: expectedText }] }],
        }));
        const childArguments = [harness, "--scope", scopePath, "--out", output, "--runtime-root", root, "--headless"];
        const environment: NodeJS.ProcessEnv = { ...process.env, CHROMIUM_PATH: testChromiumPath(), WEAVE_TEST_CONFIRMATION_TOKEN: token };
        if ("expectedToken" in options) {
            if (options.expectedToken === undefined) delete environment.WEAVE_TEST_CONFIRMATION_TOKEN;
            else environment.WEAVE_TEST_CONFIRMATION_TOKEN = options.expectedToken;
        }
        const child = spawn(process.execPath, childArguments, {
            env: environment,
            stdio: ["pipe", "pipe", "pipe"],
        });
        let stdout = "";
        let stderr = "";
        child.stdout.on("data", chunk => { stdout += chunk; });
        child.stderr.on("data", chunk => { stderr += chunk; });
        try {
            if (options.waitForHuman !== false) await waitForArtifact(join(output, "awaiting-human.json"), child);
            if (suppliedToken === null) child.stdin.end();
            else child.stdin.end(`${suppliedToken}\n`);
            const [status] = await once(child, "close", { signal: AbortSignal.timeout(20000) }) as [number | null];
            return { output, status, stdout, stderr };
        } catch (error) {
            if (child.exitCode === null && child.signalCode === null) {
                const closed = once(child, "close");
                child.kill();
                await closed;
            }
            throw error;
        }
    }

    await t.test("rejects missing and empty expected tokens without validation or cleanup residue", async () => {
        for (const [name, expectedToken] of [["missing-token", undefined], ["empty-token", ""]] as const) {
            const rejected = await attempt(name, "Synthetic Home", null, { expectedToken, waitForHuman: false });
            assert.notEqual(rejected.status, 0);
            assert.match(rejected.stderr, /confirmation token must be a nonempty string/i);
            assert.equal(existsSync(join(rejected.output, "validation.json")), false);
            assertBrowserCleanup(rejected.output);
        }
    });

    await t.test("rejects blank confirmation and EOF without saving state or validation", async () => {
        for (const [name, suppliedToken] of [["blank-confirmation", ""], ["eof-confirmation", null]] as const) {
            const rejected = await attempt(name, "Synthetic Home", suppliedToken);
            assert.notEqual(rejected.status, 0);
            assert.match(rejected.stderr, /Manual authentication was not confirmed/);
            assert.equal(existsSync(join(rejected.output, "validation.json")), false);
            assertBrowserCleanup(rejected.output);
        }
    });

    await t.test("rejects an incorrect token before suite execution and cleans the profile", async () => {
        const wrong = await attempt("wrong-token", "Synthetic Home", "incorrect-token");
        assert.notEqual(wrong.status, 0);
        assert.match(wrong.stderr, /Manual authentication was not confirmed/);
        assert.equal(existsSync(join(wrong.output, "validation.json")), false);
        assertBrowserCleanup(wrong.output);
        const awaiting = JSON.parse(readFileSync(join(wrong.output, "awaiting-human.json"), "utf8"));
        assert.equal(awaiting.instructions, "Confirm the synthetic test account");
        assert.equal("token" in awaiting, false);
    });

    await t.test("runs Chromium through Playwright after exact confirmation and removes state", async () => {
        const correct = await attempt("correct-token", "Synthetic Home", token);
        assert.equal(correct.status, 0, correct.stderr);
        assert.equal(correct.stdout.includes(token), true);
        const validation = JSON.parse(readFileSync(join(correct.output, "validation.json"), "utf8"));
        assert.equal(validation.exit, 0);
        assert.equal(validation.report.stats.expected, 1);
        assert.equal(validation.report.stats.unexpected, 0);
        assert.deepEqual(JSON.parse(validation.stdout), validation.report);
        assert.equal(validation.storageStateMode, 0o600);
        assertBrowserCleanup(correct.output);
    });

    await t.test("cleans state and profile after a failed browser assertion", async () => {
        const failed = await attempt("failed-suite", "Missing Text", token);
        assert.notEqual(failed.status, 0);
        const validation = JSON.parse(readFileSync(join(failed.output, "validation.json"), "utf8"));
        assert.notEqual(validation.exit, 0);
        assert.equal(validation.report.stats.unexpected, 1);
        assertBrowserCleanup(failed.output);
    });
});

test("marks missing Playwright results as failed with complete case fields", t => {
    const output = temporaryDirectory(t, "weave-missing-result-");
    const scope = validateScope(scopeWith());
    const analysis = analyseScope(scope, "generated");
    const outcome = writeReports({ output, scope, analysis, report: {
        suites: [],
        config: { projects: [{ use: { storageState: join(output, "storage-state.json") } }] },
    }, authentication: null });
    assert.equal(outcome.passed, false);
    assert.equal(outcome.status, "AUTOMATION_TEST_FAILED");
    const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
    assert.equal(validation.status, "AUTOMATION_TEST_FAILED");
    assert.equal(validation.cases.length, 1);
    assert.equal(validation.cases[0].passed, false);
    for (const field of [
        "id", "scopeHash", "expected", "actual", "steps", "consoleErrors", "pageErrors",
        "screenshot", "domSnapshot", "startedAt", "finishedAt", "durationMilliseconds",
    ]) assert.ok(field in validation.cases[0], field);
    assert.equal(existsSync(join(output, "RUN_COMPLETE")), false);
    assert.doesNotMatch(readFileSync(join(output, "test-report.json"), "utf8"), /storage-state\.json/);
});

test("rejects a nonempty output before resolving or launching a browser", t => {
    const work = temporaryDirectory(t, "weave-nonempty-output-");
    const output = join(work, "output");
    mkdirSync(output);
    writeFileSync(join(output, "keep.txt"), "preserve me\n");
    const scopePath = join(work, "scope.json");
    writeFileSync(scopePath, JSON.stringify(scopeWith()));
    const cli = join(root, "forge/workflows/automation-test/scripts/run-workflow.mjs");
    const result = spawnSync(process.execPath, [cli, "--scope", scopePath, "--out", output, "--runtime-root", root, "--headless"], {
        encoding: "utf8",
        env: { ...process.env, CHROMIUM_PATH: "/definitely/missing/chromium" },
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /empty|nonempty/i);
    assert.doesNotMatch(result.stderr, /Chromium executable not found/i);
    assert.equal(readFileSync(join(output, "keep.txt"), "utf8"), "preserve me\n");
    assert.equal(existsSync(join(output, "validation.json")), false);
});

test("production CLI writes complete and failed Chromium reports without partial success or session residue", { timeout: 120000 }, async t => {
    const work = temporaryDirectory(t, "weave-workflow-reports-");
    const server = createServer((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end("<!doctype html><html><body><main><h1>Synthetic Home</h1></main></body></html>");
    });
    await new Promise<void>((resolveListen, rejectListen) => {
        server.once("error", rejectListen);
        server.listen(0, "127.0.0.1", resolveListen);
    });
    t.after(() => new Promise<void>((resolveClose, rejectClose) => {
        server.close(error => error ? rejectClose(error) : resolveClose());
    }));
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const syntheticBaseUrl = `http://127.0.0.1:${address.port}`;
    const cli = join(root, "forge/workflows/automation-test/scripts/run-workflow.mjs");

    async function run(name: string, expectedText: string, secondCase = false, automaticBrowser = false) {
        const output = join(work, name);
        const scopePath = join(work, `${name}-scope.json`);
        const cases = [{ id: "home", description: "Verify the home case", path: "/", steps: [
            { action: "expectText", selector: "h1", value: expectedText },
            { action: "expectVisible", selector: "main" },
        ] }];
        if (secondCase) cases.push({ id: "second", description: "Verify the second case", path: "/", steps: [{ action: "expectVisible", selector: "h1" }] });
        writeFileSync(scopePath, JSON.stringify({ schemaVersion: "weave.automation-test.scope/v1", project: "synthetic", baseUrl: syntheticBaseUrl, output: { approved: true, overwrite: false }, evidence: { screenshot: true, domSnapshot: true }, cases }));
        const environment = { ...process.env, CHROMIUM_PATH: testChromiumPath() };
        if (automaticBrowser) delete environment.CHROMIUM_PATH;
        const child = spawn(process.execPath, [cli, "--scope", scopePath, "--out", output, "--runtime-root", root, "--headless"], {
            env: environment,
            stdio: ["pipe", "pipe", "pipe"],
        });
        let stdout = "";
        let stderr = "";
        child.stdout.on("data", chunk => { stdout += chunk; });
        child.stderr.on("data", chunk => { stderr += chunk; });
        child.stdin.end();
        try {
            const [status] = await once(child, "close", { signal: AbortSignal.timeout(60000) }) as [number | null];
            return { output, result: { status, stdout, stderr } };
        } catch (error) {
            if (child.exitCode === null && child.signalCode === null) {
                const closed = once(child, "close");
                child.kill();
                await closed;
            }
            throw error;
        }
    }

    const complete = await run("complete", "Synthetic Home", true);
    assert.equal(complete.result.status, 0, complete.result.stderr);
    const completeValidation = JSON.parse(readFileSync(join(complete.output, "validation.json"), "utf8"));
    assert.equal(completeValidation.schemaVersion, "weave.workflow.execution/v1");
    assert.equal(completeValidation.workflowId, "automation-test");
    assert.equal(completeValidation.status, "AUTOMATION_TEST_COMPLETE_NOT_PRODUCTION_CERTIFIED");
    assert.equal(completeValidation.productionReadiness, false);
    assert.equal(completeValidation.manualAuthenticationConfirmed, false);
    assert.deepEqual(completeValidation.approval, { status: "not-recorded", inferred: false });
    assert.deepEqual(completeValidation.compatibility, [
        { host: "claude-code", status: "Untested" },
        { host: "codex", status: "Untested" },
        { host: "kimi-code", status: "Untested" },
    ]);
    assert.equal(completeValidation.cases.length, 2);
    assert.ok(completeValidation.cases.every((item: { passed: boolean }) => item.passed));
    for (const item of completeValidation.cases) {
        assert.equal(item.scopeHash, completeValidation.scopeHash);
        assert.ok(item.screenshot && item.domSnapshot);
        assert.ok(statSync(join(complete.output, item.screenshot)).size > 0);
        assert.match(readFileSync(join(complete.output, item.domSnapshot), "utf8"), /Synthetic Home/);
        assert.ok(Date.parse(item.startedAt) <= Date.parse(item.finishedAt));
        assert.ok(item.durationMilliseconds >= 0);
        assert.ok(item.steps.every((step: { status: string }) => step.status === "passed"));
        assert.deepEqual(item.consoleErrors, []);
        assert.deepEqual(item.pageErrors, []);
    }
    assert.equal(completeValidation.cases[0].expected[0].value, "Synthetic Home");
    assert.equal(completeValidation.cases[0].actual[0].value, "Synthetic Home");
    assert.equal(existsSync(join(complete.output, "RUN_COMPLETE")), true);
    assert.ok(existsSync(join(complete.output, "scope-analysis.json")));
    assert.ok(existsSync(join(complete.output, "test-report.json")));
    assert.match(readFileSync(join(complete.output, "TEST_REPORT.md"), "utf8"), /evidence\/home\/screenshot\.png/);
    assertBrowserCleanup(complete.output);

    if (process.platform === "darwin") {
        const detected = await run("auto-detected", "Synthetic Home", false, true);
        assert.equal(detected.result.status, 0, detected.result.stderr);
        const detectedValidation = JSON.parse(readFileSync(join(detected.output, "validation.json"), "utf8"));
        assert.equal(detectedValidation.status, "AUTOMATION_TEST_COMPLETE_NOT_PRODUCTION_CERTIFIED");
        assertBrowserCleanup(detected.output);
    }

    const failed = await run("failed", "Missing Text");
    assert.notEqual(failed.result.status, 0);
    const failedValidation = JSON.parse(readFileSync(join(failed.output, "validation.json"), "utf8"));
    assert.equal(failedValidation.status, "AUTOMATION_TEST_FAILED");
    assert.equal(failedValidation.approval.status, "not-recorded");
    assert.equal(failedValidation.cases.length, 1);
    assert.equal(failedValidation.cases[0].passed, false);
    assert.equal(failedValidation.cases[0].expected[0].value, "Missing Text");
    assert.equal(failedValidation.cases[0].actual[0].value, "Synthetic Home");
    assert.equal(existsSync(join(failed.output, "RUN_COMPLETE")), false);
    const markdown = readFileSync(join(failed.output, "TEST_REPORT.md"), "utf8");
    assert.ok(markdown.includes("failed"));
    assert.ok(markdown.includes("Missing Text"));
    assert.ok(markdown.includes("Synthetic Home"));
    assert.ok(markdown.includes("evidence/home/screenshot.png"));
    assert.ok(statSync(join(failed.output, failedValidation.cases[0].screenshot)).size > 0);
    assert.match(readFileSync(join(failed.output, failedValidation.cases[0].domSnapshot), "utf8"), /Synthetic Home/);
    assertBrowserCleanup(failed.output);
});


type ValidatedScope = ReturnType<typeof validateScope>;

function passingPlaywrightReport() {
    return {
        suites: [{ specs: [{ title: "home", tests: [{ results: [{ status: "passed", startTime: new Date().toISOString(), duration: 1 }] }] }] }],
        errors: [] as Array<{ message: string }>,
    };
}

function passingFixture(t: TestContext, prefix: string) {
    const work = temporaryDirectory(t, prefix);
    const output = join(work, "output");
    const scope = validateScope(scopeWith());
    const analysis = analyseScope(scope, "generated");
    const evidenceDirectory = join(output, "evidence", "home");
    mkdirSync(evidenceDirectory, { recursive: true });
    writeFileSync(join(evidenceDirectory, "screenshot.png"), "synthetic png");
    writeFileSync(join(evidenceDirectory, "dom.html"), "<h1>Home</h1>");
    const evidence = {
        schemaVersion: "weave.automation-test.case-evidence/v1",
        expected: [{ action: "expectText", selector: "h1", value: "Home" }],
        actual: [{ action: "expectText", selector: "h1", value: "Home" }],
        steps: scope.cases[0].steps.map((step: ValidatedScope["cases"][number]["steps"][number]) => ({ ...step, status: "passed" })),
        consoleErrors: [],
        pageErrors: [],
        screenshot: "evidence/home/screenshot.png",
        domSnapshot: "evidence/home/dom.html",
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        durationMilliseconds: 1,
        evidenceError: null,
    };
    writeFileSync(join(evidenceDirectory, "evidence.json"), JSON.stringify(evidence));
    return { work, output, scope, analysis, evidence, report: passingPlaywrightReport() };
}

function saveFixtureEvidence(fixture: ReturnType<typeof passingFixture>): void {
    writeFileSync(join(fixture.output, "evidence", "home", "evidence.json"), JSON.stringify(fixture.evidence));
}

test("derives expectations from scope and rejects mismatched existing-suite evidence", t => {
    for (const mismatch of ["expected", "action", "arguments"] as const) {
        const fixture = passingFixture(t, `weave-scope-evidence-${mismatch}-`);
        fixture.analysis.suiteMode = "existing";
        if (mismatch === "expected") fixture.evidence.expected[0].value = "Evidence replacement";
        if (mismatch === "action") fixture.evidence.steps[0].action = "expectVisible";
        if (mismatch === "arguments") fixture.evidence.steps[0].selector = "body";
        saveFixtureEvidence(fixture);
        const outcome = writeReports({
            output: fixture.output,
            scope: fixture.scope,
            analysis: fixture.analysis,
            report: fixture.report,
            authentication: null,
            execution: { exit: 0, diagnostics: [] },
        });
        assert.equal(outcome.passed, false, mismatch);
        assert.equal(outcome.status, "AUTOMATION_TEST_FAILED", mismatch);
        const validation = JSON.parse(readFileSync(join(fixture.output, "validation.json"), "utf8"));
        assert.deepEqual(validation.cases[0].expected, [{ action: "expectText", selector: "h1", value: "Home" }], mismatch);
        assert.equal(existsSync(join(fixture.output, "RUN_COMPLETE")), false, mismatch);
    }
});

test("rejects missing or invalid evidence timestamps, durations, error arrays, and capture status", t => {
    const variants = ["schemaVersion", "startedAt", "finishedAt", "durationMilliseconds", "consoleErrors", "pageErrors", "evidenceError"] as const;
    for (const variant of variants) {
        for (const invalid of ["missing", "invalid"] as const) {
            const fixture = passingFixture(t, `weave-evidence-${variant}-${invalid}-`);
            const evidence = fixture.evidence as Record<string, unknown>;
            if (invalid === "missing") delete evidence[variant];
            else if (variant === "startedAt" || variant === "finishedAt") evidence[variant] = "not-a-timestamp";
            else if (variant === "durationMilliseconds") evidence[variant] = Number.POSITIVE_INFINITY;
            else if (variant === "consoleErrors" || variant === "pageErrors") evidence[variant] = null;
            else evidence[variant] = "Synthetic evidence capture failure";
            saveFixtureEvidence(fixture);
            const outcome = writeReports({
                output: fixture.output,
                scope: fixture.scope,
                analysis: fixture.analysis,
                report: fixture.report,
                authentication: null,
                execution: { exit: 0, diagnostics: [] },
            });
            assert.equal(outcome.passed, false, `${variant}: ${invalid}`);
            assert.equal(outcome.status, "AUTOMATION_TEST_FAILED", `${variant}: ${invalid}`);
            assert.equal(existsSync(join(fixture.output, "RUN_COMPLETE")), false, `${variant}: ${invalid}`);
        }
    }
    const negative = passingFixture(t, "weave-evidence-negative-duration-");
    negative.evidence.durationMilliseconds = -1;
    saveFixtureEvidence(negative);
    assert.equal(writeReports({ output: negative.output, scope: negative.scope, analysis: negative.analysis, report: negative.report, authentication: null, execution: { exit: 0, diagnostics: [] } }).passed, false);
});

test("includes process exit, unscoped failures, and global teardown errors in completion", t => {
    for (const failure of ["unscoped", "teardown"] as const) {
        const fixture = passingFixture(t, `weave-execution-${failure}-`);
        if (failure === "unscoped") {
            fixture.report.suites[0].specs.push({ title: "unscoped", tests: [{ results: [{ status: "failed", startTime: new Date().toISOString(), duration: 1 }] }] });
        } else {
            fixture.report.errors.push({ message: "Synthetic teardown failure" });
        }
        const execution: { exit: number; diagnostics: string[] } = { exit: failure === "unscoped" ? 1 : 0, diagnostics: failure === "teardown" ? ["Synthetic teardown failure"] : [] };
        const outcome = writeReports({
            output: fixture.output,
            scope: fixture.scope,
            analysis: fixture.analysis,
            report: fixture.report,
            authentication: null,
            execution,
        });
        assert.equal(outcome.passed, false, failure);
        assert.equal(outcome.status, "AUTOMATION_TEST_FAILED", failure);
        const validation = JSON.parse(readFileSync(join(fixture.output, "validation.json"), "utf8"));
        assert.equal(validation.execution.exit, execution.exit, failure);
        assert.equal(existsSync(join(fixture.output, "RUN_COMPLETE")), false, failure);
    }
});

test("persists scoped descriptions and execution exit status in every case report", t => {
    const fixture = passingFixture(t, "weave-case-report-fields-");
    const outcome = writeReports({
        output: fixture.output,
        scope: fixture.scope,
        analysis: fixture.analysis,
        report: fixture.report,
        authentication: null,
        execution: { exit: 0, diagnostics: [] },
    });
    assert.equal(outcome.passed, true);
    const validation = JSON.parse(readFileSync(join(fixture.output, "validation.json"), "utf8"));
    assert.equal(validation.cases[0].description, "Scoped case home");
    assert.equal(validation.cases[0].executionExit, 0);
    const markdown = readFileSync(join(fixture.output, "TEST_REPORT.md"), "utf8");
    assert.match(markdown, /Description: Scoped case home/);
    assert.match(markdown, /Execution exit: 0/);
});

test("rejects extra passing, missing, and duplicate Playwright spec IDs", t => {
    for (const variant of ["extra-passing", "missing", "duplicate"] as const) {
        const fixture = passingFixture(t, `weave-spec-integrity-${variant}-`);
        const result = { status: "passed", startTime: new Date().toISOString(), duration: 1 };
        if (variant === "extra-passing") fixture.report.suites[0].specs.push({ title: "extra", tests: [{ results: [result] }] });
        if (variant === "missing") fixture.report.suites = [];
        if (variant === "duplicate") fixture.report.suites[0].specs.push({ title: "home", tests: [{ results: [result] }] });
        const outcome = writeReports({
            output: fixture.output,
            scope: fixture.scope,
            analysis: fixture.analysis,
            report: fixture.report,
            authentication: null,
            execution: { exit: 0, diagnostics: [] },
        });
        assert.equal(outcome.passed, false, variant);
        assert.equal(outcome.status, "AUTOMATION_TEST_FAILED", variant);
        assert.equal(existsSync(join(fixture.output, "RUN_COMPLETE")), false, variant);
    }
});

test("rejects unsafe, non-file, and empty evidence artifact paths", t => {
    for (const variant of ["traversal", "absolute", "directory", "empty", "evidence-symlink", "case-symlink"] as const) {
        const fixture = passingFixture(t, `weave-artifact-${variant}-`);
        if (variant === "traversal") {
            writeFileSync(join(fixture.work, "outside.png"), "outside");
            fixture.evidence.screenshot = "../outside.png";
        }
        if (variant === "absolute") {
            const absolute = join(fixture.output, "evidence", "home", "absolute.png");
            writeFileSync(absolute, "absolute");
            fixture.evidence.screenshot = absolute;
        }
        if (variant === "directory") {
            rmSync(join(fixture.output, "evidence", "home", "screenshot.png"));
            mkdirSync(join(fixture.output, "evidence", "home", "screenshot.png"));
        }
        if (variant === "empty") writeFileSync(join(fixture.output, "evidence", "home", "screenshot.png"), "");
        if (variant === "evidence-symlink") {
            renameSync(join(fixture.output, "evidence"), join(fixture.output, "real-evidence"));
            symlinkSync("real-evidence", join(fixture.output, "evidence"), "dir");
        }
        if (variant === "case-symlink") {
            renameSync(join(fixture.output, "evidence", "home"), join(fixture.output, "evidence", "real-home"));
            symlinkSync("real-home", join(fixture.output, "evidence", "home"), "dir");
        }
        saveFixtureEvidence(fixture);
        const outcome = writeReports({
            output: fixture.output,
            scope: fixture.scope,
            analysis: fixture.analysis,
            report: fixture.report,
            authentication: null,
            execution: { exit: 0, diagnostics: [] },
        });
        assert.equal(outcome.passed, false, variant);
        assert.equal(outcome.status, "AUTOMATION_TEST_FAILED", variant);
        assert.equal(existsSync(join(fixture.output, "RUN_COMPLETE")), false, variant);
    }
});

test("sanitizes state and profile paths recursively in every persisted report", t => {
    const fixture = passingFixture(t, "weave-report-sanitization-");
    const statePath = join(fixture.output, "storage-state.json");
    const profilePath = join(fixture.output, "browser-profile");
    fixture.report.errors.push({ message: `Raw report error: ${statePath} ${profilePath}` });
    (fixture.report as Record<string, unknown>).nested = { message: `Nested report error: ${statePath}`, storageState: statePath };
    (fixture.evidence.consoleErrors as string[]).push(`Console error: ${statePath}`);
    (fixture.evidence.pageErrors as string[]).push(`Page error: ${profilePath}`);
    (fixture.evidence.actual[0] as Record<string, unknown>).error = `Observation error: ${statePath}`;
    saveFixtureEvidence(fixture);
    const outcome = writeReports({
        output: fixture.output,
        scope: fixture.scope,
        analysis: fixture.analysis,
        report: fixture.report,
        authentication: null,
        execution: { exit: 0, diagnostics: [] },
    });
    assert.equal(outcome.passed, false);
    for (const file of ["test-report.json", "TEST_REPORT.md", "validation.json"]) {
        const persisted = readFileSync(join(fixture.output, file), "utf8");
        assert.equal(persisted.includes(statePath), false, file);
        assert.equal(persisted.includes(profilePath), false, file);
        assert.match(persisted, /<redacted-session-state>|<redacted-browser-profile>/, file);
    }
    assert.equal(JSON.parse(readFileSync(join(fixture.output, "test-report.json"), "utf8")).nested.storageState, undefined);
});

const productionCli = join(root, "forge/workflows/automation-test/scripts/run-workflow.mjs");

function writeScopeFile(work: string, name: string, scope: unknown): string {
    const path = join(work, `${name}-scope.json`);
    writeFileSync(path, JSON.stringify(scope));
    return path;
}

function stubRuntime(work: string, name: string, source: string, executable = true): string {
    const runtimeRoot = join(work, name);
    const validator = join(runtimeRoot, "packages", "validator");
    const moduleDirectory = join(validator, "node_modules", "@playwright", "test");
    const binDirectory = join(validator, "node_modules", ".bin");
    mkdirSync(moduleDirectory, { recursive: true });
    mkdirSync(binDirectory, { recursive: true });
    writeFileSync(join(validator, "package.json"), JSON.stringify({ name: "synthetic-runtime", type: "commonjs" }));
    writeFileSync(join(moduleDirectory, "package.json"), JSON.stringify({ name: "@playwright/test", main: "index.js" }));
    writeFileSync(join(moduleDirectory, "index.js"), "module.exports = {};\n");
    const cli = join(binDirectory, "playwright");
    writeFileSync(cli, source);
    if (executable) chmodSync(cli, 0o700);
    return runtimeRoot;
}

test("rejects unsafe scoped inputs before browser launch or output persistence", t => {
    const work = temporaryDirectory(t, "weave-input-persistence-");
    const scenarios = [
        ["schema", { ...scopeWith(), schemaVersion: "unsupported" }, /schemaVersion/i],
        ["manual-otp", { ...scopeWith(), manualAuthentication: { instructions: "Enter OTP 123456" } }, /OTP|sensitive/i],
        ["session-field", { ...scopeWith(), cases: [{ ...scopeWith().cases[0], sessionState: "do-not-persist" }] }, /session|field/i],
        ["storage-field", scopeWith("/", [{ ...assertion(), storageState: "do-not-persist" }]), /storage|field/i],
        ["mfa-value", scopeWith("/", [{ action: "fill", selector: "#mfa", value: "123456" }, assertion()]), /MFA|sensitive/i],
        ["base-token-query", scopeWith("/", undefined, "http://localhost:3000/?token=do-not-persist"), /sensitive|token/i],
        ["case-session-query", scopeWith("/?session=do-not-persist"), /sensitive|session/i],
        ["goto-credential-query", scopeWith("/", [{ action: "goto", path: "/?credential=do-not-persist" }, assertion()]), /sensitive|credential/i],
        ["click-credential-selector", scopeWith("/", [{ action: "click", selector: "#credential" }, assertion()]), /sensitive|credential/i],
        ["select-token-value", scopeWith("/", [{ action: "select", selector: "#role", value: "token=do-not-persist" }, assertion()]), /sensitive|token/i],
        ["expect-session-value", scopeWith("/", [{ action: "expectText", selector: "h1", value: "session=do-not-persist" }]), /sensitive|session/i],
    ] as const;
    for (const [name, scope, expected] of scenarios) {
        const scopePath = writeScopeFile(work, name, scope);
        const output = join(work, `${name}-output`);
        const result = spawnSync(process.execPath, [productionCli, "--scope", scopePath, "--out", output, "--runtime-root", root, "--headless"], {
            encoding: "utf8",
            env: { ...process.env, CHROMIUM_PATH: "/definitely/missing/chromium" },
        });
        assert.equal(result.status, 1, name);
        assert.match(result.stderr, expected, name);
        assert.equal(existsSync(output), false, `${name}: no output or secret may persist`);
        assert.equal(existsSync(join(work, "scope-analysis.json")), false, name);
    }
});

test("rejects manual authentication with headless CLI execution before browser launch", t => {
    const work = temporaryDirectory(t, "weave-manual-headless-");
    const scopePath = writeScopeFile(work, "manual", { ...scopeWith(), manualAuthentication: { instructions: "Confirm synthetic sign-in" } });
    const output = join(work, "output");
    const result = spawnSync(process.execPath, [productionCli, "--scope", scopePath, "--out", output, "--runtime-root", root, "--headless"], {
        encoding: "utf8",
        env: { ...process.env, CHROMIUM_PATH: "/definitely/missing/chromium" },
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /manual authentication.*headless|headless.*manual authentication/i);
    assert.equal(existsSync(output), false);
});

test("signal while awaiting human prevents state creation and project writes", { timeout: 15000 }, async t => {
    const work = temporaryDirectory(t, "weave-manual-abort-project-");
    const project = join(work, "project");
    const output = join(work, "output");
    const contextClosedMarker = join(work, "context-closed");
    mkdirSync(project);
    const runtimeRoot = stubRuntime(work, "runtime", "#!/bin/sh\nexit 0\n");
    writeFileSync(join(runtimeRoot, "packages", "validator", "node_modules", "@playwright", "test", "index.js"), `const { writeFileSync } = require("node:fs");
module.exports.chromium = { launchPersistentContext: async () => ({
    route: async () => {}, routeWebSocket: async () => {},
    pages: () => [{ goto: async () => {} }],
    storageState: async () => { throw new Error("storage state must not be created"); },
    close: async () => writeFileSync(process.env.WEAVE_TEST_CONTEXT_CLOSED, "closed"),
}) };
`);
    const scope = { ...scopeWith(), manualAuthentication: { instructions: "Confirm synthetic sign-in" } };
    const validated = validateScope(scope);
    const analysis = analyseScope(validated, "generated");
    const approvalRoot = join(work, "approvals");
    const previousStore = process.env.WEAVE_AUTOMATION_APPROVAL_ROOT;
    process.env.WEAVE_AUTOMATION_APPROVAL_ROOT = approvalRoot;
    issueProjectWriteHandoff(project, analysis.projectWriteToken, analysis.scopeHash);
    t.after(() => {
        if (previousStore === undefined) delete process.env.WEAVE_AUTOMATION_APPROVAL_ROOT;
        else process.env.WEAVE_AUTOMATION_APPROVAL_ROOT = previousStore;
    });
    const scopePath = writeScopeFile(work, "scope", scope);
    const child = spawn(process.execPath, [productionCli, "--scope", scopePath, "--out", output, "--runtime-root", runtimeRoot, "--project-root", project, "--approve-project-write", analysis.projectWriteToken], {
        env: { ...process.env, WEAVE_AUTOMATION_APPROVAL_ROOT: approvalRoot, WEAVE_TEST_CONTEXT_CLOSED: contextClosedMarker, CHROMIUM_PATH: testChromiumPath() },
        stdio: ["pipe", "pipe", "pipe"],
    });
    t.after(() => { if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL"); });
    await waitForArtifact(join(output, "awaiting-human.json"), child);
    assert.equal(existsSync(join(project, "tests")), false, "project writes must wait for authentication and interruption checks");
    child.kill("SIGTERM");
    const [status] = await once(child, "close", { signal: AbortSignal.timeout(5000) }) as [number | null];
    assert.equal(status, 143);
    assert.equal(existsSync(contextClosedMarker), true);
    assert.equal(existsSync(join(output, "storage-state.json")), false);
    assert.equal(existsSync(join(output, "RUN_COMPLETE")), false);
    assert.equal(existsSync(join(project, "tests")), false);
});

test("cleans session state and terminates Playwright on SIGINT and SIGTERM", { timeout: 30000 }, async t => {
    for (const signal of ["SIGINT", "SIGTERM"] as const) {
        const work = temporaryDirectory(t, `weave-signal-cleanup-${signal.toLowerCase()}-`);
        const childPidPath = join(work, "playwright.pid");
        const runtimeRoot = stubRuntime(work, "runtime", `#!/usr/bin/env node
const { writeFileSync } = require("node:fs");
writeFileSync(process.env.WEAVE_TEST_CHILD_PID, String(process.pid));
setTimeout(() => process.stdout.write(JSON.stringify({ suites: [], errors: [] })), 30000);
`);
        const scopePath = writeScopeFile(work, "scope", scopeWith());
        const output = join(work, "output");
        const child = spawn(process.execPath, [productionCli, "--scope", scopePath, "--out", output, "--runtime-root", runtimeRoot, "--headless"], {
            env: { ...process.env, WEAVE_TEST_CHILD_PID: childPidPath, CHROMIUM_PATH: testChromiumPath() },
            stdio: ["pipe", "pipe", "pipe"],
        });
        let stderr = "";
        child.stderr.on("data", chunk => { stderr += chunk; });
        let playwrightPid: number | undefined;
        t.after(() => {
            if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
            if (playwrightPid) {
                try { process.kill(playwrightPid, "SIGKILL"); } catch {}
            }
        });
        await waitForArtifact(childPidPath, child);
        playwrightPid = Number(readFileSync(childPidPath, "utf8"));
        writeFileSync(join(output, "storage-state.json"), "synthetic session state", { mode: 0o600 });
        mkdirSync(join(output, "browser-profile"));
        writeFileSync(join(output, "browser-profile", "state"), "synthetic profile");
        child.kill(signal);
        const [status] = await once(child, "close", { signal: AbortSignal.timeout(5000) }) as [number | null];
        assert.notEqual(status, 0, `${signal}: ${stderr}`);
        let childAlive = true;
        try { process.kill(playwrightPid, 0); } catch { childAlive = false; }
        assert.equal(childAlive, false, `${signal}: Playwright child was terminated`);
        assertBrowserCleanup(output);
        playwrightPid = undefined;
    }
});

test("converts Playwright spawn, empty stdout, and malformed JSON into sanitized failed reports", async t => {
    const work = temporaryDirectory(t, "weave-execution-diagnostics-");
    const scenarios = [
        ["spawn", "", false],
        ["empty", "#!/usr/bin/env node\nprocess.stderr.write('\\u001b[31mSynthetic empty output\\u001b[0m');\n", true],
        ["malformed", "#!/usr/bin/env node\nprocess.stdout.write('not-json');\n", true],
    ] as const;
    for (const [name, source, executable] of scenarios) {
        await t.test(name, () => {
            const output = join(work, `${name}-output`);
            const runtimeRoot = stubRuntime(work, `${name}-runtime`, source, executable);
            const scopePath = writeScopeFile(work, name, scopeWith());
            const result = spawnSync(process.execPath, [productionCli, "--scope", scopePath, "--out", output, "--runtime-root", runtimeRoot, "--headless"], {
                encoding: "utf8",
                env: { ...process.env, CHROMIUM_PATH: testChromiumPath() },
            });
            assert.equal(result.status, 1, result.stderr);
            const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
            assert.equal(validation.status, "AUTOMATION_TEST_FAILED");
            assert.equal(validation.execution.exit, 1);
            assert.ok(validation.execution.diagnostics.length > 0);
            assert.equal(existsSync(join(output, "RUN_COMPLETE")), false);
            const markdown = readFileSync(join(output, "TEST_REPORT.md"), "utf8");
            assert.ok(markdown.includes("failed"));
            assert.doesNotMatch(markdown, /\u001b\[/);
            assert.doesNotMatch(markdown, /storage-state\.json|browser-profile/);
            assertBrowserCleanup(output);
        });
    }
});

test("fails when a popup attempts a mutating request outside the scoped origin", { timeout: 120000 }, async t => {
    const work = temporaryDirectory(t, "weave-popup-request-guard-");
    const received: string[] = [];
    const secondServer = createServer((request, response) => {
        received.push(`${request.method} ${request.url}`);
        response.writeHead(200, { "content-type": "text/plain", "access-control-allow-origin": "*" });
        response.end("received");
    });
    await new Promise<void>((resolveListen, rejectListen) => {
        secondServer.once("error", rejectListen);
        secondServer.listen(0, "127.0.0.1", resolveListen);
    });
    t.after(() => new Promise<void>((resolveClose, rejectClose) => {
        secondServer.close(error => error ? rejectClose(error) : resolveClose());
    }));
    const secondAddress = secondServer.address();
    assert.ok(secondAddress && typeof secondAddress === "object");
    const secondOrigin = `http://127.0.0.1:${secondAddress.port}`;
    const server = createServer((request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        if (request.url === "/popup") {
            response.end(`<!doctype html><html><body><script>fetch(${JSON.stringify(secondOrigin)}, { method: "POST", body: "synthetic" }).catch(() => {});</script></body></html>`);
        } else {
            response.end("<!doctype html><html><body><h1>Home</h1><button id=\"open-popup\" onclick=\"window.open('/popup')\">Open</button></body></html>");
        }
    });
    await new Promise<void>((resolveListen, rejectListen) => {
        server.once("error", rejectListen);
        server.listen(0, "127.0.0.1", resolveListen);
    });
    t.after(() => new Promise<void>((resolveClose, rejectClose) => {
        server.close(error => error ? rejectClose(error) : resolveClose());
    }));
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const scoped = scopeWith("/", [
        { action: "click", selector: "#open-popup" },
        { action: "wait", milliseconds: 500 },
        assertion(),
    ], `http://127.0.0.1:${address.port}`);
    const scopePath = writeScopeFile(work, "popup", scoped);
    const output = join(work, "output");
    const result = await spawnWorkflow(scopePath, output);
    const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
    assert.deepEqual(received, [], `second origin received a request; workflow status ${result.status}`);
    assert.notEqual(result.status, 0, result.stdout);
    assert.equal(validation.status, "AUTOMATION_TEST_FAILED");
    assert.equal(existsSync(join(output, "RUN_COMPLETE")), false);
    assert.ok(validation.cases[0].consoleErrors.some((message: string) => message.includes(`Blocked synthetic request: POST ${secondOrigin}`)));
    assertBrowserCleanup(output);
});

test("detects existing Playwright suites only as references and executes generated scoped tests", { timeout: 120000 }, async t => {
    const work = temporaryDirectory(t, "weave-existing-reference-");
    const project = join(work, "project");
    mkdirSync(project);
    writeFileSync(join(project, "playwright.config.cjs"), "throw new Error('Existing configuration must not execute');\n");
    writeFileSync(join(project, "home.spec.cjs"), "throw new Error('Existing spec must not execute');\n");
    const server = createServer((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end("<!doctype html><html><body><h1>Home</h1></body></html>");
    });
    await new Promise<void>((resolveListen, rejectListen) => {
        server.once("error", rejectListen);
        server.listen(0, "127.0.0.1", resolveListen);
    });
    t.after(() => new Promise<void>((resolveClose, rejectClose) => {
        server.close(error => error ? rejectClose(error) : resolveClose());
    }));
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const scopePath = writeScopeFile(work, "reference", scopeWith("/", undefined, `http://127.0.0.1:${address.port}`));
    const output = join(work, "output");
    const result = await spawnWorkflow(scopePath, output, ["--project-root", project]);
    const failureDetails = existsSync(join(output, "TEST_REPORT.md")) ? readFileSync(join(output, "TEST_REPORT.md"), "utf8") : "";
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}\n${failureDetails}`);
    const analysis = JSON.parse(readFileSync(join(output, "scope-analysis.json"), "utf8"));
    assert.equal(analysis.suiteMode, "generated");
    assert.equal(analysis.referenceSuiteDetected, true);
    assert.equal(analysis.referenceSuiteExecuted, false);
    const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
    assert.equal(validation.status, "AUTOMATION_TEST_COMPLETE_NOT_PRODUCTION_CERTIFIED");
    assertBrowserCleanup(output);
});

async function spawnWorkflow(scopePath: string, output: string, extraArguments: string[] = [], approvalStore?: string) {
    const child = spawn(process.execPath, [productionCli, "--scope", scopePath, "--out", output, "--runtime-root", root, "--headless", ...extraArguments], {
        env: {
            ...process.env,
            CHROMIUM_PATH: testChromiumPath(),
            ...(approvalStore ? { WEAVE_AUTOMATION_APPROVAL_ROOT: approvalStore } : {}),
        },
        stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", chunk => { stdout += chunk; });
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.stdin.end();
    try {
        const [status] = await once(child, "close", { signal: AbortSignal.timeout(60000) }) as [number | null];
        return { status, stdout, stderr };
    } catch (error) {
        if (child.exitCode === null && child.signalCode === null) {
            const closed = once(child, "close");
            child.kill();
            await closed;
        }
        throw error;
    }
}

test("consumes a scope-bound project-write approval exactly once across real CLI invocations", { timeout: 120000 }, async t => {
    const work = temporaryDirectory(t, "weave-persistent-approval-");
    const project = join(work, "project");
    const approvalStore = join(work, "operator-approvals");
    mkdirSync(project);
    const server = createServer((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end("<!doctype html><html><body><h1>Home</h1></body></html>");
    });
    await new Promise<void>((resolveListen, rejectListen) => {
        server.once("error", rejectListen);
        server.listen(0, "127.0.0.1", resolveListen);
    });
    t.after(() => new Promise<void>((resolveClose, rejectClose) => {
        server.close(error => error ? rejectClose(error) : resolveClose());
    }));
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const scoped = scopeWith("/", undefined, `http://127.0.0.1:${address.port}`);
    const scopePath = writeScopeFile(work, "approved", scoped);
    const first = await spawnWorkflow(scopePath, join(work, "first-output"), ["--project-root", project], approvalStore);
    assert.equal(first.status, 0, first.stderr);
    assert.deepEqual(readdirSync(project), [], "unapproved invocation leaves the project completely unchanged");
    assert.equal(statSync(approvalStore).mode & 0o777, 0o700);
    const analysis = JSON.parse(readFileSync(join(work, "first-output", "scope-analysis.json"), "utf8"));
    assert.match(analysis.projectWriteToken, /^[0-9a-f]{32}$/);

    const changedScope = writeScopeFile(work, "changed", scopeWith("/", [{ action: "expectText", selector: "h1", value: "Changed" }], scoped.baseUrl));
    const wrongScope = await spawnWorkflow(changedScope, join(work, "wrong-scope-output"), ["--project-root", project, "--approve-project-write", analysis.projectWriteToken], approvalStore);
    assert.equal(wrongScope.status, 1);
    assert.match(wrongScope.stderr, /scope|approval|token/i);
    assert.equal(existsSync(join(project, "tests", "weave-automation")), false);

    const second = await spawnWorkflow(scopePath, join(work, "second-output"), ["--project-root", project, "--approve-project-write", analysis.projectWriteToken], approvalStore);
    assert.equal(second.status, 0, second.stderr);
    assert.ok(existsSync(join(project, "tests", "weave-automation", "home.spec.cjs")));
    assert.ok(existsSync(join(project, "tests", "weave-automation", "steps.cjs")));
    assert.deepEqual(readdirSync(approvalStore), [], "atomic unlink leaves no consumed approval residue");
    assertBrowserCleanup(join(work, "second-output"));

    rmSync(join(project, "tests", "weave-automation"), { recursive: true });
    const reused = await spawnWorkflow(scopePath, join(work, "reused-output"), ["--project-root", project, "--approve-project-write", analysis.projectWriteToken], approvalStore);
    assert.equal(reused.status, 1);
    assert.match(reused.stderr, /approval|token|consumed/i);
    assert.equal(existsSync(join(project, "tests", "weave-automation")), false);
});

test("captures delayed final DOM text after successful and failed Playwright assertions", { timeout: 120000 }, async t => {
    const work = temporaryDirectory(t, "weave-delayed-observation-");
    const server = createServer((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end(`<!doctype html><html><body><h1>Loading</h1><script>
            setTimeout(() => { document.querySelector("h1").textContent = "Synthetic Home"; }, 150);
        </script></body></html>`);
    });
    await new Promise<void>((resolveListen, rejectListen) => {
        server.once("error", rejectListen);
        server.listen(0, "127.0.0.1", resolveListen);
    });
    t.after(() => new Promise<void>((resolveClose, rejectClose) => {
        server.close(error => error ? rejectClose(error) : resolveClose());
    }));
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = `http://127.0.0.1:${address.port}`;
    for (const [name, expected, exit] of [["passing", "Synthetic Home", 0], ["failing", "Missing Text", 1]] as const) {
        const scopePath = writeScopeFile(work, name, scopeWith("/", [assertion()], base));
        const scoped = JSON.parse(readFileSync(scopePath, "utf8"));
        scoped.cases[0].steps[0].value = expected;
        writeFileSync(scopePath, JSON.stringify(scoped));
        const output = join(work, `${name}-output`);
        const result = await spawnWorkflow(scopePath, output);
        assert.equal(result.status, exit, result.stderr);
        const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
        assert.equal(validation.cases[0].actual[0].value, "Synthetic Home", name);
        assert.equal(validation.cases[0].expected[0].value, expected, name);
        assertBrowserCleanup(output);
    }
});

test("defines the canonical automation-test manifest, instructions, examples, and scenarios", () => {
    const workflowRoot = join(root, "forge/workflows/automation-test");
    const manifest = JSON.parse(readFileSync(join(workflowRoot, "capability.json"), "utf8"));
    assert.equal(manifest.schemaVersion, "weave.workflow/v1");
    assert.equal(manifest.id, "weave.quality.automation-test");
    assert.equal(manifest.version, "1.0.0");
    assert.equal(manifest.edition, "FORGE");
    assert.deepEqual(manifest.stages.map((stage: Record<string, any>) => ({
        id: stage.id,
        type: stage.type,
        capability: stage.capability,
    })), [
        { id: "analyse-scope", type: "capability", capability: { id: "weave.quality.qa-plan", version: ">=1.0.0 <2.0.0" } },
        { id: "prepare-browser-suite", type: "capability", capability: { id: "weave.quality.qa-plan", version: ">=1.0.0 <2.0.0" } },
        { id: "manual-authentication", type: "approval", capability: undefined },
        { id: "execute-browser-tests", type: "capability", capability: { id: "weave.quality.qa-plan", version: ">=1.0.0 <2.0.0" } },
        { id: "record-test-evidence", type: "capability", capability: { id: "weave.quality.qa-plan", version: ">=1.0.0 <2.0.0" } },
    ]);
    assert.ok(manifest.stages.every((stage: { required: boolean }) => stage.required));
    assert.deepEqual(manifest.stages[2].approvalGate, {
        decision: "Confirm only manual authentication or authorization is complete",
        evidence: ["awaiting-human.json"],
    });
    assert.deepEqual(manifest.dependencies.capabilities, [{ id: "weave.quality.qa-plan", version: ">=1.0.0 <2.0.0", required: true }]);
    assert.deepEqual(manifest.outputs.map((output: { name: string }) => output.name), ["scope-analysis", "test-report", "test-report-markdown", "validation"]);
    for (const file of ["scope-analysis.json", "test-report.json", "TEST_REPORT.md", "validation.json"]) assert.ok(JSON.stringify(manifest.outputs).includes(file), file);
    assert.deepEqual(manifest.recovery.artifacts, ["scope-analysis.json", "awaiting-human.json"]);
    assert.deepEqual(manifest.compatibility.map((item: { status: string }) => item.status), ["Verified", "Untested", "Verified"]);
    assert.equal(manifest.provenance.origin, "WEAVE-original");
    assert.equal(manifest.safety.externalWrites, "none");
    const preconditions = manifest.preconditions.join("\n");
    assert.match(preconditions, /browser binaries/i);
    assert.match(preconditions, /Playwright/);
    assert.match(preconditions, /manual authentication/i);

    const workflow = readFileSync(join(workflowRoot, "WORKFLOW.md"), "utf8");
    const invocation = `WEAVE_RUNTIME_ROOT=/tmp/weave-consumer \\
CHROMIUM_PATH='/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' \\
node weave/workflows/automation-test/scripts/run-workflow.mjs \\
  --scope weave/workflows/automation-test/examples/scope.json \\
  --out /tmp/automation-test-output \\
  --runtime-root /tmp/weave-consumer \\
  --headless`;
    assert.ok(workflow.includes(invocation));
    for (const pattern of [/visible/i, /output-only/i, /one-time approval token/i, /failure report/i, /storage state/i, /browser profile/i]) assert.match(workflow, pattern);

    const exampleScope = validateScope(JSON.parse(readFileSync(join(workflowRoot, "examples/scope.json"), "utf8")));
    assert.equal(exampleScope.project, "synthetic-local-site");
    assert.equal(exampleScope.baseUrl, "http://localhost:3000");
    assert.equal(exampleScope.cases[0].steps[0].value, "Synthetic Home");
    assert.match(readFileSync(join(workflowRoot, "examples/workflow.md"), "utf8"), /synthetic/i);
    const scenarios = JSON.parse(readFileSync(join(workflowRoot, "tests/scenarios.json"), "utf8"));
    assert.equal(scenarios.schemaVersion, "weave.workflow.scenarios/v1");
    assert.equal(scenarios.workflowId, "weave.quality.automation-test");
    assert.ok(scenarios.scenarios.some((scenario: { expected: { status: string } }) => scenario.expected.status === "AUTOMATION_TEST_COMPLETE_NOT_PRODUCTION_CERTIFIED"));
    assert.ok(scenarios.scenarios.some((scenario: { expected: { status: string } }) => scenario.expected.status === "AUTOMATION_TEST_FAILED"));
    const manualScenario = scenarios.scenarios.find((scenario: { input: { manualAuthentication?: unknown } }) => scenario.input.manualAuthentication !== undefined);
    assert.equal(typeof manualScenario.input.manualAuthentication.instructions, "string");
    assert.doesNotThrow(() => validateScope({ ...exampleScope, manualAuthentication: manualScenario.input.manualAuthentication }));
    assert.deepEqual(validateCapabilities({ root, capabilityPaths: ["core/skills/quality/qa-plan", "forge/workflows/automation-test"] }), []);
});

test("installed automation-test output runs from an extracted candidate with enforced source-read denial", { skip: process.platform !== "darwin" ? "macOS sandbox-exec is required" : false, timeout: 240000 }, async t => {
    const work = temporaryDirectory(t, "weave-automation-installed-");
    const candidate = join(work, "candidate.zip");
    const packaged = spawnSync("python3", [join(root, "scripts/release/package-candidate.py"), "--root", root, "--out", candidate], {
        encoding: "utf8",
        cwd: root,
        timeout: 120000,
    });
    assert.equal(packaged.status, 0, packaged.stderr);
    const extracted = join(work, "extracted");
    const extraction = spawnSync("python3", [join(root, "scripts/release/verify-candidate.py"), candidate, "--extract", extracted], {
        encoding: "utf8",
        cwd: work,
        timeout: 120000,
    });
    assert.equal(extraction.status, 0, extraction.stderr);
    assert.equal(JSON.parse(extraction.stdout).capabilities, capabilityCount);
    const runtimeInstall = spawnSync("npm", ["ci", "--ignore-scripts"], {
        encoding: "utf8",
        cwd: join(extracted, "packages/validator"),
        timeout: 120000,
        env: { ...process.env, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1" },
    });
    assert.equal(runtimeInstall.status, 0, runtimeInstall.stderr);

    const extractedCli = join(extracted, "packages/validator/dist/packages/cli/src/cli.js");
    const installedTarget = join(work, "installed");
    const install = spawnSync(process.execPath, [extractedCli, "install", "--host", "kimi-code", "--target", installedTarget, "--id", "weave.quality.automation-test", "--yes"], {
        encoding: "utf8",
        cwd: extracted,
        env: { ...process.env, WEAVE_STATE_HOME: join(work, "state") },
    });
    assert.equal(install.status, 0, install.stderr);
    const lock = JSON.parse(readFileSync(join(installedTarget, ".weave/lock.json"), "utf8"));
    assert.deepEqual(lock.capabilities, {
        "weave.quality.automation-test": "1.0.0",
        "weave.quality.qa-plan": "1.0.0",
    });

    const consumer = join(work, "consumer");
    cpSync(installedTarget, consumer, { recursive: true, verbatimSymlinks: true });
    mkdirSync(join(consumer, "packages/validator"), { recursive: true });
    cpSync(join(extracted, "packages/validator/package.json"), join(consumer, "packages/validator/package.json"));
    cpSync(join(extracted, "packages/validator/package-lock.json"), join(consumer, "packages/validator/package-lock.json"));
    cpSync(join(extracted, "packages/validator/node_modules"), join(consumer, "packages/validator/node_modules"), { recursive: true, verbatimSymlinks: true });
    const deniedRoots = [realpathSync(root), realpathSync(extracted)];
    const sandboxProfile = ["(version 1)", "(allow default)", ...deniedRoots.map(path => `(deny file-read* (subpath "${path}"))`)].join("\n");
    for (const deniedRoot of deniedRoots) {
        const probe = spawnSync("sandbox-exec", ["-p", sandboxProfile, process.execPath, "-e", `require("node:fs").readFileSync(${JSON.stringify(join(deniedRoot, "registry.json"))})`], { encoding: "utf8" });
        assert.notEqual(probe.status, 0, deniedRoot);
        assert.match(probe.stderr, /Operation not permitted/i, deniedRoot);
    }

    const server = createServer((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end("<!doctype html><html><body><main><h1>Synthetic Home</h1></main></body></html>");
    });
    await new Promise<void>((resolveListen, rejectListen) => {
        server.once("error", rejectListen);
        server.listen(0, "127.0.0.1", resolveListen);
    });
    t.after(() => new Promise<void>((resolveClose, rejectClose) => {
        server.close(error => error ? rejectClose(error) : resolveClose());
    }));
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const installedScopePath = join(consumer, "weave/workflows/automation-test/examples/scope.json");
    const installedScope = JSON.parse(readFileSync(installedScopePath, "utf8"));
    installedScope.baseUrl = `http://127.0.0.1:${address.port}`;
    writeFileSync(installedScopePath, JSON.stringify(installedScope, null, 2) + "\n");

    const output = join(work, "output");
    const child = spawn("sandbox-exec", ["-p", sandboxProfile, process.execPath,
        join(consumer, "weave/workflows/automation-test/scripts/run-workflow.mjs"),
        "--scope", installedScopePath,
        "--out", output,
        "--runtime-root", consumer,
        "--headless",
    ], {
        cwd: consumer,
        env: {
            ...process.env,
            WEAVE_RUNTIME_ROOT: consumer,
            CHROMIUM_PATH: testChromiumPath(),
        },
        stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", chunk => { stdout += chunk; });
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.stdin.end();
    let result: { status: number | null; stdout: string; stderr: string };
    try {
        const [status] = await once(child, "close", { signal: AbortSignal.timeout(60000) }) as [number | null];
        result = { status, stdout, stderr };
    } catch (error) {
        if (child.exitCode === null && child.signalCode === null) {
            const closed = once(child, "close");
            child.kill();
            await closed;
        }
        throw error;
    }
    const runtimeIdentity = {
        cli: realpathSync(join(consumer, "packages/validator/node_modules/.bin/playwright")),
        module: realpathSync(join(consumer, "packages/validator/node_modules/@playwright/test/index.js")),
    };
    const consumerRealpath = realpathSync(consumer);
    assert.equal(runtimeIdentity.cli, join(consumerRealpath, "packages/validator/node_modules/@playwright/test/cli.js"));
    assert.equal(runtimeIdentity.module, join(consumerRealpath, "packages/validator/node_modules/@playwright/test/index.js"));
    const failureDetails = existsSync(join(output, "TEST_REPORT.md")) ? readFileSync(join(output, "TEST_REPORT.md"), "utf8") : "";
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}\n${JSON.stringify(runtimeIdentity)}\n${failureDetails}`);
    const analysis = JSON.parse(readFileSync(join(output, "scope-analysis.json"), "utf8"));
    const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
    assert.equal(analysis.caseCount, 1);
    assert.equal(analysis.assertionCount, 1);
    assert.equal(validation.scopeHash, analysis.scopeHash);
    assert.equal(validation.status, "AUTOMATION_TEST_COMPLETE_NOT_PRODUCTION_CERTIFIED");
    assert.equal(validation.productionReadiness, false);
    assert.deepEqual(validation.approval, { status: "not-recorded", inferred: false });
    assert.ok(validation.compatibility.every((item: { status: string }) => item.status === "Untested"));
    assert.equal(validation.cases.length, 1);
    assert.equal(validation.cases[0].passed, true);
    assert.equal(validation.cases[0].scopeHash, analysis.scopeHash);
    assert.deepEqual(validation.cases[0].expected, [{ action: "expectText", selector: "h1", value: "Synthetic Home" }]);
    assert.deepEqual(validation.cases[0].actual, validation.cases[0].expected);
    assert.ok(validation.cases[0].steps.every((step: { status: string }) => step.status === "passed"));
    assert.ok(statSync(join(output, validation.cases[0].screenshot)).size > 0);
    assert.match(readFileSync(join(output, validation.cases[0].domSnapshot), "utf8"), /Synthetic Home/);
    const report = JSON.parse(readFileSync(join(output, "test-report.json"), "utf8"));
    assert.equal(report.stats.expected, 1);
    assert.equal(report.stats.unexpected, 0);
    assert.match(readFileSync(join(output, "TEST_REPORT.md"), "utf8"), /Status: passed/);
    assert.equal(existsSync(join(output, "RUN_COMPLETE")), true);
    assertBrowserCleanup(output);
    assert.doesNotMatch(readFileSync(join(output, "test-report.json"), "utf8"), /storageState|storage-state\.json|browser-profile/);
});
