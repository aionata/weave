import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const runner = resolve(root, "enterprise/workflows/discovery-to-solution-blueprint/scripts/run-workflow.py");
const brief = resolve(root, "examples/enterprise/discovery-to-solution-blueprint/brief.md");
const expectedFiles = ["01-problem-framing.md", "02-stakeholders.md", "03-current-state.md", "04-process-map.md", "05-requirements.md", "06-feasibility.md", "07-solution-blueprint.md", "08-adr.md", "09-approval.md", "validation.json"];

function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8" });
}

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-enterprise-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("builds a solution blueprint without inventing customer facts, metrics, or production delivery", t => {
    const directory = outputRoot(t);
    const result = run(["--brief", brief, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    for (const file of expectedFiles) assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "SOLUTION_BLUEPRINT_COMPLETE_NOT_PRODUCTION_DELIVERED");
    assert.equal(validation.implementationExecuted, false);
    assert.equal(validation.deploymentExecuted, false);
    assert.equal(validation.externalWrites, false);
    assert.equal(validation.approval.status, "pending");
    const blueprint = readFileSync(join(directory, "07-solution-blueprint.md"), "utf8");
    for (const text of ["System context", "High-level design", "Low-level design", "API and event design", "Security boundaries", "Deployment architecture"]) assert.match(blueprint, new RegExp(text));
    const adr = readFileSync(join(directory, "08-adr.md"), "utf8");
    assert.match(adr, /Deterministic integration workflow/);
    assert.match(adr, /Agentic orchestration is not selected/);
    const feasibility = readFileSync(join(directory, "06-feasibility.md"), "utf8");
    assert.match(feasibility, /No ROI, transaction volume, availability target, or production capacity is assumed/);
});

test("rejects an incomplete enterprise brief without creating validation evidence", t => {
    const directory = outputRoot(t);
    const incomplete = join(directory, "incomplete.md");
    writeFileSync(incomplete, "# Brief\n\n## Summary\nAn enterprise problem\n");
    const result = run(["--brief", incomplete, "--out", directory]);
    assert.equal(result.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
});

test("refuses to overwrite existing solution artifacts", t => {
    const directory = outputRoot(t);
    const result = run(["--brief", brief, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    const before = readFileSync(join(directory, "01-problem-framing.md"), "utf8");
    const second = run(["--brief", brief, "--out", directory]);
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-problem-framing.md"), "utf8"), before);
});

test("validates discovery and architecture skills, workflow, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "enterprise/skills/discovery/discovery-analysis",
        "enterprise/skills/discovery/requirements-feasibility",
        "enterprise/skills/solution-architecture/solution-blueprint",
        "enterprise/skills/solution-architecture/architecture-decisions",
        "enterprise/workflows/discovery-to-solution-blueprint",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
});
