import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const runner = resolve(root, "forge/workflows/client-brief-to-production-delivery/scripts/run-workflow.py");
const brief = resolve(root, "examples/forge/client-brief-to-production-delivery/brief.md");
const expectedFiles = ["01-discovery.md", "02-requirements.md", "03-estimate.md", "04-architecture.md", "05-delivery-plan.md", "06-handover.md", "07-approval.md", "validation.json"];

function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8" });
}

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-forge-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("executes the synthetic client workflow with every stage and no production-delivery claim", t => {
    const directory = outputRoot(t);
    const result = run(["--brief", brief, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    for (const file of expectedFiles) assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "PLANNING_COMPLETE_NOT_PRODUCTION_DELIVERED");
    assert.equal(validation.implementationExecuted, false);
    assert.equal(validation.deploymentExecuted, false);
    assert.equal(validation.externalWrites, false);
    assert.equal(validation.approval.status, "pending");
    const estimate = readFileSync(join(directory, "03-estimate.md"), "utf8");
    assert.match(estimate, /No delivery date or cost commitment/);
    const approval = readFileSync(join(directory, "07-approval.md"), "utf8");
    assert.match(approval, /Human approval is required/);
});

test("rejects an incomplete brief without inventing requirements", t => {
    const directory = outputRoot(t);
    const incomplete = join(directory, "incomplete.md");
    writeFileSync(incomplete, "# Brief\n\n## Summary\nA small app\n");
    const result = run(["--brief", incomplete, "--out", directory]);
    assert.equal(result.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
});

test("refuses to overwrite existing workflow artifacts", t => {
    const directory = outputRoot(t);
    const result = run(["--brief", brief, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    const before = readFileSync(join(directory, "01-discovery.md"), "utf8");
    const second = run(["--brief", brief, "--out", directory]);
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-discovery.md"), "utf8"), before);
});

test("validates consulting skills, workflow, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "forge/skills/consulting/client-brief-analysis",
        "forge/skills/consulting/scope-estimation",
        "forge/skills/consulting/delivery-planning",
        "forge/skills/consulting/client-handover",
        "forge/workflows/client-brief-to-production-delivery",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    const failures = validateCapabilities({ root, capabilityPaths });
    assert.deepEqual(failures, []);
});
