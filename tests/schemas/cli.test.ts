import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

type OutputRecord = { kind: string; [key: string]: any };

const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(import.meta.dirname, "../../packages/validator/src/cli.js");
const examples = [
    "templates/skill/command-output-log",
    "templates/agent/repository-reviewer",
    "templates/workflow/change-review",
    "templates/integration/issue-tracker",
];

function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
}

function records(output: string): OutputRecord[] {
    return output.trim().split("\n").filter(Boolean).map(line => JSON.parse(line));
}

test("prints JSON-lines and exits zero for valid capabilities", () => {
    const result = run([root, ...examples]);
    assert.equal(result.status, 0, result.stderr);
    const output = records(result.stdout);
    assert.equal(output.filter(record => record.kind === "PASS").length, 4);
    assert.deepEqual(output.at(-1), { kind: "SUMMARY", capabilities: 4, failures: 0 });
    assert.equal(result.stderr, "");
});

test("prints actionable JSON errors and exits one for invalid input", () => {
    const result = run([root, "tests/schemas/fixtures/invalid-json"]);
    assert.equal(result.status, 1);
    const output = records(result.stdout);
    assert.ok(output.some(record => record.kind === "FAIL" && record.rule === "manifest-json" && record.path && record.action));
    assert.ok((output.at(-1)?.failures ?? 0) > 0);
});

test("prints schema-level failures outside capability directories", (t: TestContext) => {
    const emptyRoot = mkdtempSync(join(tmpdir(), "weave-empty-root-"));
    t.after(() => rmSync(emptyRoot, { recursive: true, force: true }));
    const result = run([emptyRoot, resolve(root, "templates/skill/command-output-log")]);
    assert.equal(result.status, 1);
    const output = records(result.stdout);
    assert.ok(output.some(record => record.kind === "FAIL" && record.rule === "schema-missing" && record.action));
});
