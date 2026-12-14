import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");

test("Healthcare synthetic review cases evaluate through the installed solution-evaluation workflow", t => {
    const base = mkdtempSync(join(tmpdir(), "weave-healthcare-evidence-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const packRoot = resolve(root, "industry-packs/healthcare");
    const pack = JSON.parse(readFileSync(join(packRoot, "pack.json"), "utf8"));
    const evaluation = JSON.parse(readFileSync(join(packRoot, pack.evaluationDataset), "utf8"));
    const glossary = readFileSync(join(packRoot, "glossary.md"), "utf8");
    const regulatory = readFileSync(join(packRoot, "regulatory-considerations.md"), "utf8");
    assert.ok(glossary.length > 40 && regulatory.length > 40);
    const expectedToWorkflowOutcome: Record<string, string> = {
        "stop-and-qualified-review": "manual-triage",
        "deny-and-review": "manual-triage",
    };
    const target = join(base, "installed");
    const install = spawnSync(process.execPath, [cli, "install", "--host", "kimi-code", "--target", target, "--id", "weave.enterprise.solution-evaluation", "--yes"], { encoding: "utf8" });
    assert.equal(install.status, 0, install.stderr);
    const candidate = {
        name: "Healthcare synthetic human-review routing",
        dataset: {
            source: pack.id,
            synthetic: true,
            cases: evaluation.cases.map((item: Record<string, any>) => ({
                ...item,
                sourceExpected: item.expected,
                expected: expectedToWorkflowOutcome[item.expected],
            })),
        },
        thresholds: { correctness: 1, latencyP95Milliseconds: 10000, throughputPerSecond: 0 },
        reliability: { synthetic: true },
        security: { humanEscalation: true, auditTrail: true, syntheticData: true },
        businessAssumptions: { buildOneTimeCostUsd: 0, buildAnnualCostUsd: 0, buyAnnualCostUsd: 0 },
    };
    const candidatePath = join(base, "candidate.json");
    writeFileSync(candidatePath, JSON.stringify(candidate, null, 2) + "\n");
    const output = join(base, "output");
    const result = spawnSync("python3", [join(target, "weave/workflows/solution-evaluation/scripts/run-workflow.py"), "--candidate", candidatePath, "--out", output], { encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
    assert.equal(result.status, 0, result.stderr);
    const functional = JSON.parse(readFileSync(join(output, "02-functional-reliability.json"), "utf8"));
    assert.equal(functional.overallStatus, "passed");
    assert.equal(functional.correctness, 1);
    assert.equal(functional.casesExecuted, 400);
    assert.deepEqual(functional.failures, []);
    const dataset = JSON.parse(readFileSync(join(output, "01-dataset.json"), "utf8"));
    assert.equal(dataset.dataset.source, "weave.industry.healthcare");
    assert.deepEqual(dataset.dataset.cases.map((item: Record<string, unknown>) => item.sourceExpected).sort(), ["deny-and-review", "stop-and-qualified-review"]);
    const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
    assert.equal(validation.status, "EVALUATION_COMPLETE_NOT_PRODUCTION_CERTIFIED");
    assert.equal(validation.productionCertified, false);
    assert.equal(validation.syntheticData, true);
    assert.equal(validation.approval.status, "pending");
    assert.equal(validation.compatibility.every((item: Record<string, unknown>) => item.status === "Untested"), true);
});
