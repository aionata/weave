import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join, relative } from "node:path";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
const expectedArtifacts = ["01-scope.md", "02-success-criteria.md", "03-architecture.md", "04-scaffold.md", "05-data.json", "06-integrations.json", "07-implementation.json", "08-test-report.json", "09-evaluation.json", "10-demo-handover.md", "11-approval.md", "validation.json"];

function snapshot(directory: string): Record<string, string> {
    const result: Record<string, string> = {};
    const visit = (current: string): void => {
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            const path = join(current, entry.name);
            if (entry.isDirectory()) visit(path);
            else if (entry.isFile()) result[relative(directory, path)] = readFileSync(path, "utf8");
        }
    };
    visit(directory);
    return result;
}

function installed(t: TestContext, host: "claude-code" | "codex" | "kimi-code" = "kimi-code") {
    const base = mkdtempSync(join(tmpdir(), "weave-poc-installed-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const target = join(base, "installation");
    const install = spawnSync(process.execPath, [cli, "install", "--host", host, "--target", target, "--id", "weave.enterprise.problem-to-poc", "--yes"], { encoding: "utf8" });
    assert.equal(install.status, 0, install.stderr);
    return { base, target, runner: join(target, "weave/workflows/problem-to-poc/scripts/run-workflow.py"), brief: join(target, "weave/workflows/problem-to-poc/examples/brief.md") };
}

function run(runner: string, args: string[]): SpawnSyncReturns<string> {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
}

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-poc-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("installed workflow executes on generated Claude, Codex, and Kimi output with real test evidence", t => {
    for (const host of ["claude-code", "codex", "kimi-code"] as const) {
        const fixture = installed(t, host);
        const directory = outputRoot(t);
        const result = run(fixture.runner, ["--brief", fixture.brief, "--out", directory]);
        assert.equal(result.status, 0, `${host}: ${result.stderr}`);
        for (const file of expectedArtifacts) assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
        const tests = JSON.parse(readFileSync(join(directory, "08-test-report.json"), "utf8"));
        assert.equal(tests.status, 0);
        assert.equal(tests.executed, true);
        const integrations = JSON.parse(readFileSync(join(directory, "06-integrations.json"), "utf8"));
        assert.equal(integrations.localJson.kind, "real-local-integration");
        assert.equal(integrations.notifications.kind, "mocked-external-integration");
        const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
        assert.equal(validation.status, "POC_COMPLETE_NOT_PRODUCTION_READY");
        assert.equal(validation.implementationExecuted, true);
        assert.equal(validation.deploymentExecuted, false);
        assert.equal(validation.approval.status, "not-recorded");
        assert.equal(validation.compatibility.every((item: Record<string, unknown>) => item.status === "Untested"), true);
    }
});

test("copied installed workflow executes repeatedly without the source checkout and updates idempotently", t => {
    const fixture = installed(t);
    const consumer = join(fixture.base, "consumer");
    cpSync(fixture.target, consumer, { recursive: true });
    const copiedRunner = join(consumer, "weave/workflows/problem-to-poc/scripts/run-workflow.py");
    const copiedBrief = join(consumer, "weave/workflows/problem-to-poc/examples/brief.md");
    const firstOutput = outputRoot(t);
    const secondOutput = outputRoot(t);
    const first = run(copiedRunner, ["--brief", copiedBrief, "--out", firstOutput]);
    const second = run(copiedRunner, ["--brief", copiedBrief, "--out", secondOutput]);
    assert.equal(first.status, 0, first.stderr);
    assert.equal(second.status, 0, second.stderr);
    for (const output of [firstOutput, secondOutput]) {
        const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
        assert.equal(validation.status, "POC_COMPLETE_NOT_PRODUCTION_READY");
        assert.equal(JSON.parse(readFileSync(join(output, "08-test-report.json"), "utf8")).status, 0);
        assert.deepEqual(JSON.parse(readFileSync(join(output, "09-evaluation.json"), "utf8")).actualSummary, JSON.parse(readFileSync(join(output, "09-evaluation.json"), "utf8")).expectedSummary);
    }
    const beforeUpdate = snapshot(fixture.target);
    const update = spawnSync(process.execPath, [cli, "update", "--host", "kimi-code", "--target", fixture.target, "--yes"], { encoding: "utf8" });
    assert.equal(update.status, 0, update.stderr);
    assert.deepEqual(snapshot(fixture.target), beforeUpdate);
});

test("missing required asset fails explicitly without a success artifact", t => {
    const fixture = installed(t);
    const missing = join(fixture.target, "weave/workflows/problem-to-poc/assets/poc-template/data/events.json");
    rmSync(missing);
    const directory = outputRoot(t);
    const result = run(fixture.runner, ["--brief", fixture.brief, "--out", directory]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /events\.json/);
    assert.match(result.stderr, /missing|required/i);
    assert.doesNotMatch(result.stdout, /POC_COMPLETE/);
    assert.equal(existsSync(join(directory, "validation.json")), false);
});

test("missing required installed capability fails before workflow execution", t => {
    const fixture = installed(t);
    const lockPath = join(fixture.target, ".weave/lock.json");
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    delete lock.capabilities["weave.poc.poc-scope"];
    writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n");
    const directory = outputRoot(t);
    const result = run(fixture.runner, ["--brief", fixture.brief, "--out", directory]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /weave\.poc\.poc-scope/);
    assert.match(result.stderr, /missing|required/i);
    assert.doesNotMatch(result.stdout, /POC_COMPLETE/);
    assert.equal(existsSync(join(directory, "validation.json")), false);
});

test("POC template unit tests pass independently", () => {
    const result = spawnSync("python3", [resolve(root, "enterprise/workflows/problem-to-poc/assets/poc-template/test_poc.py")], { encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
    assert.equal(result.status, 0, result.stderr);
});

test("rejects incomplete briefs and overwrites without destructive writes", t => {
    const fixture = installed(t);
    const directory = outputRoot(t);
    const incomplete = join(directory, "incomplete.md");
    writeFileSync(incomplete, "# Brief\n\n## Problem\nBuild a POC\n");
    const missing = run(fixture.runner, ["--brief", incomplete, "--out", directory]);
    assert.equal(missing.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
    const complete = run(fixture.runner, ["--brief", fixture.brief, "--out", directory]);
    assert.equal(complete.status, 0, complete.stderr);
    const before = readFileSync(join(directory, "01-scope.md"), "utf8");
    const second = run(fixture.runner, ["--brief", fixture.brief, "--out", directory]);
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-scope.md"), "utf8"), before);
});

test("validates POC skills, workflow, declared assets, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "enterprise/skills/poc-engineering/poc-scope",
        "enterprise/skills/poc-engineering/poc-implementation",
        "enterprise/skills/poc-engineering/poc-evaluation-handover",
        "enterprise/workflows/problem-to-poc",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
    const manifest = JSON.parse(readFileSync(resolve(root, "enterprise/workflows/problem-to-poc/capability.json"), "utf8"));
    for (const path of ["assets/poc-template/poc.py", "assets/poc-template/test_poc.py", "assets/poc-template/data/events.json", "assets/poc-template/expected.json", "assets/poc-template/README.md", "examples/brief.md"]) {
        assert.ok(manifest.references.includes(path) || manifest.examples.includes(path), path);
    }
});
