import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const runner = resolve(root, "enterprise/workflows/solution-evaluation/scripts/run-workflow.py");
const candidate = resolve(root, "examples/enterprise/solution-evaluation/candidate.json");

function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8" });
}

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-evaluation-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("evaluates correctness, latency, security, escalation, and business value with evidence labels", t => {
    const directory = outputRoot(t);
    const result = run(["--candidate", candidate, "--out", directory]);
    assert.equal(result.status, 0, result.stderr);
    for (const file of ["01-dataset.json", "02-functional-reliability.json", "03-security-auditability.json", "04-cost-outcomes.json", "05-business-value.json", "06-evaluation-report.md", "07-approval.md", "validation.json"]) {
        assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
    }
    const functional = JSON.parse(readFileSync(join(directory, "02-functional-reliability.json"), "utf8"));
    assert.equal(functional.overallStatus, "passed");
    assert.equal(functional.measured, true);
    const security = JSON.parse(readFileSync(join(directory, "03-security-auditability.json"), "utf8"));
    assert.equal(security.humanEscalation, true);
    const business = JSON.parse(readFileSync(join(directory, "05-business-value.json"), "utf8"));
    assert.equal(business.evidenceType, "estimated");
    assert.equal(business.threeYearTco.build, 28000);
    assert.equal(business.threeYearTco.buy, 36000);
    const report = readFileSync(join(directory, "06-evaluation-report.md"), "utf8");
    assert.match(report, /Measured execution evidence/);
    assert.match(report, /Estimated business inputs/);
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "EVALUATION_COMPLETE_NOT_PRODUCTION_CERTIFIED");
    assert.equal(validation.approval.status, "pending");
});

test("failed evaluation cases block a passing report", t => {
    const directory = outputRoot(t);
    const result = run(["--candidate", candidate, "--out", directory, "--force-incorrect"]);
    assert.equal(result.status, 1);
    const functional = JSON.parse(readFileSync(join(directory, "02-functional-reliability.json"), "utf8"));
    assert.equal(functional.overallStatus, "failed");
    assert.ok(functional.failures.length > 0);
});

test("rejects incomplete candidates and overwrites without destructive writes", t => {
    const directory = outputRoot(t);
    const incomplete = join(directory, "candidate.json");
    writeFileSync(incomplete, JSON.stringify({ name: "incomplete" }));
    const missing = run(["--candidate", incomplete, "--out", directory]);
    assert.equal(missing.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
    const complete = run(["--candidate", candidate, "--out", directory]);
    assert.equal(complete.status, 0, complete.stderr);
    const before = readFileSync(join(directory, "01-dataset.json"), "utf8");
    const second = run(["--candidate", candidate, "--out", directory]);
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-dataset.json"), "utf8"), before);
});

test("validates evaluation skills, workflow, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "enterprise/skills/solution-evaluation/evaluation-datasets",
        "enterprise/skills/solution-evaluation/solution-scorecard",
        "enterprise/skills/business-value/business-value-analysis",
        "enterprise/workflows/solution-evaluation",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
});
