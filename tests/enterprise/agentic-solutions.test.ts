import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const runner = resolve(root, "enterprise/workflows/ai-solution-design-and-evaluation/scripts/run-workflow.py");
const brief = resolve(root, "examples/enterprise/ai-solution-design-and-evaluation/brief.md");

function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8" });
}

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-agentic-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("selects deterministic automation and documents agent contracts without unjustified agents", t => {
    const directory = outputRoot(t);
    const result = run(["--brief", brief, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    for (const file of ["01-pattern-selection.md", "02-agent-design.md", "03-orchestration-memory.md", "04-guardrails.md", "05-evaluation.json", "06-cost-observability.json", "07-approval.md", "validation.json"]) {
        assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
    }
    const pattern = readFileSync(join(directory, "01-pattern-selection.md"), "utf8");
    assert.match(pattern, /Deterministic workflow is selected/);
    assert.match(pattern, /Single-agent and multi-agent architectures are not selected/);
    const design = readFileSync(join(directory, "02-agent-design.md"), "utf8");
    assert.match(design, /No agent role is created/);
    const guardrails = readFileSync(join(directory, "04-guardrails.md"), "utf8");
    assert.match(guardrails, /Human approval/);
    const evaluation = JSON.parse(readFileSync(join(directory, "05-evaluation.json"), "utf8"));
    assert.equal(evaluation.overallStatus, "passed");
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "AI_SOLUTION_DESIGN_COMPLETE_NOT_PRODUCTION_DELIVERED");
    assert.equal(validation.providerExecuted, false);
    assert.equal(validation.approval.status, "pending");
});

test("evaluation failure remains visible and blocks success", t => {
    const directory = outputRoot(t);
    const result = run(["--brief", brief, "--out", directory, "--force-incorrect"]);
    assert.equal(result.status, 1);
    const evaluation = JSON.parse(readFileSync(join(directory, "05-evaluation.json"), "utf8"));
    assert.equal(evaluation.overallStatus, "failed");
    assert.ok(evaluation.failures.length > 0);
});

test("rejects incomplete briefs and overwrites without destructive writes", t => {
    const directory = outputRoot(t);
    const incomplete = join(directory, "incomplete.md");
    writeFileSync(incomplete, "# Brief\n\n## Problem\nRoute documents\n");
    const missing = run(["--brief", incomplete, "--out", directory]);
    assert.equal(missing.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
    const complete = run(["--brief", brief, "--out", directory]);
    assert.equal(complete.status, 0, complete.stderr);
    const before = readFileSync(join(directory, "01-pattern-selection.md"), "utf8");
    const second = run(["--brief", brief, "--out", directory]);
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-pattern-selection.md"), "utf8"), before);
});

test("validates agentic solution skills, workflow, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "enterprise/skills/agentic-solutions/automation-pattern-selection",
        "enterprise/skills/agentic-solutions/agent-solution-design",
        "enterprise/skills/agentic-solutions/agent-evaluation",
        "enterprise/workflows/ai-solution-design-and-evaluation",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
});
