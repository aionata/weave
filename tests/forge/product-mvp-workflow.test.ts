import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const runner = resolve(root, "forge/workflows/product-idea-to-mvp/scripts/run-workflow.py");
const idea = resolve(root, "tests/fixtures/workflow-inputs/product-idea.md");
const expectedFiles = ["01-problem-validation.md", "02-user-research.md", "03-prd.md", "04-mvp-scope.md", "05-architecture.md", "06-delivery-plan.md", "07-release-plan.md", "08-analytics-plan.md", "09-approval.md", "validation.json"];

function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8" });
}

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-mvp-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("executes the hypothetical startup lifecycle without AI defaults or invented evidence", t => {
    const directory = outputRoot(t);
    const result = run(["--idea", idea, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    for (const file of expectedFiles) assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "MVP_PLAN_COMPLETE_NOT_PRODUCTION_DELIVERED");
    assert.equal(validation.implementationExecuted, false);
    assert.equal(validation.deploymentExecuted, false);
    assert.equal(validation.externalWrites, false);
    assert.equal(validation.approval.status, "not-recorded");
    const research = readFileSync(join(directory, "02-user-research.md"), "utf8");
    assert.match(research, /No user interviews or usage metrics have been performed/);
    const architecture = readFileSync(join(directory, "05-architecture.md"), "utf8");
    assert.match(architecture, /AI features are not included/);
    assert.match(architecture, /Microservices are not selected/);
    const analytics = readFileSync(join(directory, "08-analytics-plan.md"), "utf8");
    assert.match(analytics, /No baseline conversion, retention, revenue, or customer-acquisition cost is assumed/);
});

test("rejects an incomplete startup idea without creating a validation report", t => {
    const directory = outputRoot(t);
    const incomplete = join(directory, "incomplete.md");
    writeFileSync(incomplete, "# Idea\n\n## Concept\nAn app\n");
    const result = run(["--idea", incomplete, "--out", directory]);
    assert.equal(result.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
});

test("refuses to overwrite existing MVP artifacts", t => {
    const directory = outputRoot(t);
    const result = run(["--idea", idea, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    const before = readFileSync(join(directory, "01-problem-validation.md"), "utf8");
    const second = run(["--idea", idea, "--out", directory]);
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-problem-validation.md"), "utf8"), before);
});

test("validates product skills, workflow, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "forge/skills/product/problem-validation",
        "forge/skills/product/product-requirements",
        "forge/skills/product/mvp-architecture",
        "forge/skills/product/release-analytics",
        "forge/workflows/product-idea-to-mvp",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
});
