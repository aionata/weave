import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "../../../../..");
const runner = resolve(root, "scripts/evidence/capture-behavior.py");

function fixture(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-behavior-evidence-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

function capture(args: string[]) {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8", cwd: root });
}

function common(directory: string, capability: string, level: string, command: string[]): string[] {
    return [
        "--capability", capability,
        "--scenario", "observable-behavior",
        "--evidence-level", level,
        "--out", join(directory, `${capability.replaceAll(".", "-")}.json`),
        "--expect-exit", "0",
        "--expect-stdout", "# pass",
        "--command", "/usr/bin/env", "-u", "NODE_TEST_CONTEXT", process.execPath, ...command,
    ];
}

test("captures local observable evidence and functional assertions without compatibility claims", t => {
    const directory = fixture(t);
    const out = join(directory, "local.json");
    const result = capture([
        "--capability", "weave.design.find-usage",
        "--scenario", "synthetic-command",
        "--evidence-level", "local-runner",
        "--input-fixture", "tests/fixtures/synthetic",
        "--limitation", "Synthetic local command only",
        "--out", out,
        "--expect-exit", "0",
        "--expect-stdout", "expected-output",
        "--command", process.execPath, "-e", "console.log('expected-output')",
    ]);
    assert.equal(result.status, 0, result.stderr);
    const evidence = JSON.parse(readFileSync(out, "utf8"));
    assert.equal(evidence.schemaVersion, "weave.behavioral-evidence/v1");
    assert.equal(evidence.capability.id, "weave.design.find-usage");
    assert.equal(evidence.capability.version, "1.0.0");
    assert.equal(evidence.capability.kind, "skill");
    assert.equal(evidence.evidenceLevel, "local-runner");
    assert.equal(evidence.execution.exitStatus, 0);
    assert.ok(evidence.execution.startedAt);
    assert.ok(evidence.execution.durationMilliseconds >= 0);
    assert.deepEqual(evidence.execution.command, [process.execPath, "-e", "console.log('expected-output')"]);
    assert.equal(evidence.actual.stdout, "expected-output\n");
    assert.equal(evidence.functionalAssertions.every((item: { passed: boolean }) => item.passed), true);
    assert.equal(evidence.compatibilityStatus, "Untested");
    assert.equal(evidence.aiHostExecution, false);
});

test("failed functional assertions produce nonzero status and failed evidence without overwriting", t => {
    const directory = fixture(t);
    const out = join(directory, "failure.json");
    const args = [
        "--capability", "weave.design.find-usage",
        "--scenario", "intended-mismatch",
        "--evidence-level", "local-runner",
        "--out", out,
        "--expect-stdout", "required-but-absent",
        "--command", process.execPath, "-e", "console.log('actual')",
    ];
    const first = capture(args);
    assert.equal(first.status, 1);
    const evidence = JSON.parse(readFileSync(out, "utf8"));
    assert.equal(evidence.result, "failed");
    assert.equal(evidence.functionalAssertions.some((item: { passed: boolean }) => !item.passed), true);
    const before = readFileSync(out, "utf8");
    const repeated = capture(args);
    assert.equal(repeated.status, 1);
    assert.equal(readFileSync(out, "utf8"), before);
});

test("AI-host evidence requires explicit host identity before executing", t => {
    const directory = fixture(t);
    const out = join(directory, "host.json");
    const result = capture([
        "--capability", "weave.design.find-usage",
        "--scenario", "unqualified-host",
        "--evidence-level", "ai-host",
        "--out", out,
        "--command", process.execPath, "-e", "console.log('not host evidence')",
    ]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /host|adapter|model|version/i);
    assert.equal(existsSync(out), false);
});

test("six representative capabilities produce distinct local or installed-output evidence", t => {
    const directory = fixture(t);
    const scenarios = [
        { id: "weave.design.find-usage", level: "local-runner", command: ["--test", "--test-name-pattern=usage discovery", "packages/validator/dist/tests/core/tdd-design.test.js"] },
        { id: "weave.git.git-pr-diff", level: "local-runner", command: ["--test", "--test-name-pattern=merge-base diff", "packages/validator/dist/tests/core/git-workflows.test.js"] },
        { id: "weave.testing.test-output-to-logfile", level: "local-runner", command: ["--test", "--test-name-pattern=log capture", "packages/validator/dist/tests/core/git-workflows.test.js"] },
        { id: "weave.enterprise.problem-to-poc", level: "installed-output", command: ["--test", "packages/validator/dist/tests/enterprise/problem-to-poc.test.js"] },
        { id: "weave.enterprise.api-to-reusable-connector", level: "installed-output", command: ["--test", "packages/validator/dist/tests/enterprise/connectors.test.js"] },
        { id: "weave.ai.ai-feature-development", level: "installed-output", command: ["--test", "packages/validator/dist/tests/forge/ai-feature-workflow.test.js"] },
    ];
    for (const scenario of scenarios) {
        const result = capture(common(directory, scenario.id, scenario.level, scenario.command));
        const path = join(directory, `${scenario.id.replaceAll(".", "-")}.json`);
        if (result.status !== 0) assert.equal(result.status, 0, `${scenario.id}: ${readFileSync(path, "utf8")}`);
        const evidence = JSON.parse(readFileSync(path, "utf8"));
        assert.equal(evidence.capability.id, scenario.id);
        assert.equal(evidence.evidenceLevel, scenario.level);
        assert.equal(evidence.result, "passed");
        assert.equal(evidence.aiHostExecution, false);
        assert.equal(evidence.compatibilityStatus, "Untested");
    }
});


test("arbitrary commands with complete synthetic host metadata cannot create AI-host evidence", t => {
    const directory = fixture(t);
    const out = join(directory, "evidence.json");
    const existing = join(directory, "existing.json");
    const marker = join(directory, "command-executed");
    writeFileSync(existing, "existing evidence\n");
    for (const destination of [out, existing]) {
        const result = capture([
            "--capability", "weave.design.find-usage",
            "--scenario", "arbitrary-command",
            "--evidence-level", "ai-host",
            "--host", "codex",
            "--host-version", "0.177.3",
            "--adapter-version", "0.1.1",
            "--model", "synthetic-not-a-real-model",
            "--out", destination,
            "--expect-exit", "0",
            "--expect-stdout", "not an AI host",
            "--command", process.execPath, "-e", `require('node:fs').writeFileSync('${marker}','executed');console.log('not an AI host')`,
        ]);
        assert.equal(result.status, 1, result.stdout);
        assert.match(result.stderr, /AI-host.*unsupported|unsupported.*AI-host/i);
        assert.equal(existsSync(marker), false, "rejection must occur before arbitrary command execution");
        if (destination === out) assert.equal(existsSync(out), false);
        else assert.equal(readFileSync(existing, "utf8"), "existing evidence\n");
    }
});
