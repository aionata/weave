import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";

type Scenario = { id: string; input: Record<string, any>; expected: Record<string, any> };

const root = resolve(import.meta.dirname, "../../../../..");

function scenario(name: string): { skillId: string; scenarios: Scenario[] } {
    return JSON.parse(readFileSync(resolve(root, "core/skills/testing", name, "tests/scenarios.json"), "utf8")) as { skillId: string; scenarios: { id: string; input: Record<string, any>; expected: Record<string, any> }[] };
}

function runNodeTests(directory: string): SpawnSyncReturns<string> {
    return spawnSync(process.execPath, ["math.test.js"], { cwd: directory, encoding: "utf8" });
}

test("red-green-refactor proves intended failure, minimum pass, and behavior-preserving refactor", t => {
    const directory = mkdtempSync(join(tmpdir(), "weave-tdd-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    writeFileSync(join(directory, "package.json"), JSON.stringify({ type: "module" }));
    const red = scenario("tdd-failing-test").scenarios.find(item => item.id === "intended-failing-test");
    const green = scenario("tdd-make-it-pass").scenarios.find(item => item.id === "minimal-implementation-passes");
    const refactor = scenario("tdd-refactor").scenarios.find(item => item.id === "behavior-preserving-refactor");
    assert.ok(red && green && refactor);
    writeFileSync(join(directory, "math.js"), red.input.productionSource);
    writeFileSync(join(directory, "math.test.js"), red.input.testSource);
    assert.notEqual(runNodeTests(directory).status, 0);
    writeFileSync(join(directory, "math.js"), green.input.productionSource);
    assert.equal(runNodeTests(directory).status, 0);
    writeFileSync(join(directory, "math.js"), refactor.input.productionSource);
    assert.equal(runNodeTests(directory).status, 0);
    assert.equal(readFileSync(join(directory, "math.test.js"), "utf8"), red.input.testSource);
    assert.equal(red.expected.failureReason, "missing-export");
    assert.equal(green.expected.exitStatus, 0);
    assert.equal(refactor.expected.exitStatus, 0);
});

test("design scenarios require evidence rather than pattern or architecture guesses", () => {
    for (const name of ["design-patterns", "find-usage", "refactor", "review-design-doc"]) {
        const value = JSON.parse(readFileSync(resolve(root, "core/skills/design", name, "tests/scenarios.json"), "utf8")) as { scenarios: Scenario[] };
        assert.ok(value.scenarios.length >= 2);
        for (const item of value.scenarios) {
            assert.ok(item.input && Object.keys(item.input).length > 0);
            assert.ok(item.expected && Object.keys(item.expected).length > 0);
        }
    }
});

test("usage discovery identifies definition, construction, and calls in production code", t => {
    const directory = mkdtempSync(join(tmpdir(), "weave-usage-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const value = JSON.parse(readFileSync(resolve(root, "core/skills/design/find-usage/tests/scenarios.json"), "utf8")) as { scenarios: Scenario[] };
    const item = value.scenarios.find(item => item.id === "class-usage-tracing");
    assert.ok(item);
    writeFileSync(join(directory, "calculator.ts"), item.input.productionSource);
    const result = spawnSync("rg", ["-n", "Calculator|new Calculator|\\.add\\(", join(directory, "calculator.ts")], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    for (const expected of item.expected.evidence) assert.ok(result.stdout.includes(expected), `${expected} missing from ${result.stdout}`);
    assert.equal(item.expected.excludeTests, true);
});
