import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const runner = resolve(root, "forge/workflows/ai-feature-development/scripts/run-workflow.py");
const idea = resolve(root, "tests/fixtures/workflow-inputs/ai-feature-idea.md");

function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8" });
}

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-ai-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("RAG workflow answers with citations, rejects unknowns, and measures cost and latency", t => {
    const directory = outputRoot(t);
    const result = run(["--idea", idea, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    for (const file of ["01-feasibility.md", "02-architecture.md", "03-api-data-design.md", "04-implementation.json", "05-evaluation.json", "06-cost-latency.json", "07-release-plan.md", "08-approval.md", "validation.json"]) {
        assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
    }
    const evaluation = JSON.parse(readFileSync(join(directory, "05-evaluation.json"), "utf8"));
    assert.equal(evaluation.overallStatus, "passed");
    assert.equal(evaluation.simulatedProvider, true);
    assert.ok(evaluation.cases.every((item: { expectedCitations: string[]; expectedAnswer: string }) => item.expectedCitations.length > 0 || item.expectedAnswer === "not enough information"));
    const implementation = JSON.parse(readFileSync(join(directory, "04-implementation.json"), "utf8"));
    assert.equal(implementation.externalWrites, false);
    const metrics = JSON.parse(readFileSync(join(directory, "06-cost-latency.json"), "utf8"));
    assert.ok(metrics.measuredElapsedMilliseconds >= 0);
    assert.equal(metrics.providerCostUsd, 0);
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "AI_FEATURE_PLAN_COMPLETE_NOT_PRODUCTION_DELIVERED");
    assert.equal(validation.approval.status, "not-recorded");
});

test("evaluation failure is not reported as a pass", t => {
    const directory = outputRoot(t);
    const result = run(["--idea", idea, "--out", directory, "--force-incorrect"]);
    assert.equal(result.status, 1);
    const evaluation = JSON.parse(readFileSync(join(directory, "05-evaluation.json"), "utf8"));
    assert.equal(evaluation.overallStatus, "failed");
    assert.ok(evaluation.failures.length > 0);
});

test("missing knowledge produces no fabricated answer or validation report", t => {
    const directory = outputRoot(t);
    const emptyIdea = join(directory, "empty.md");
    writeFileSync(emptyIdea, "# Idea\n\n## Concept\nAn app\n");
    const result = run(["--idea", emptyIdea, "--out", directory]);
    assert.equal(result.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
});

test("refuses to overwrite AI feature artifacts", t => {
    const directory = outputRoot(t);
    const result = run(["--idea", idea, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    const before = readFileSync(join(directory, "01-feasibility.md"), "utf8");
    const second = run(["--idea", idea, "--out", directory]);
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-feasibility.md"), "utf8"), before);
});

test("validates full-stack and AI skills, workflow, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "forge/skills/fullstack/application-architecture",
        "forge/skills/fullstack/backend-reliability",
        "forge/skills/ai-application-engineering/llm-integration",
        "forge/skills/ai-application-engineering/rag-evaluation",
        "forge/workflows/ai-feature-development",
        "forge/skills/product/release-analytics",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
});
