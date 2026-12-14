import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const proposalRunner = resolve(root, "enterprise/workflows/rfp-to-technical-proposal/scripts/run-workflow.py");
const transitionRunner = resolve(root, "enterprise/workflows/poc-to-production/scripts/run-workflow.py");
const rfp = resolve(root, "examples/enterprise/rfp-to-technical-proposal/rfp.json");
const poc = resolve(root, "examples/enterprise/poc-to-production/poc.json");

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-transition-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("RFP workflow traces requirements and refuses unsupported compliance claims", t => {
    const directory = outputRoot(t);
    const result = spawnSync("python3", [proposalRunner, "--rfp", rfp, "--out", directory], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    for (const file of ["01-requirements.json", "02-compliance-matrix.json", "03-architecture.md", "04-estimation.json", "05-vendor-comparison.json", "06-demo-objections.md", "07-technical-proposal.md", "08-approval.md", "validation.json"]) {
        assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
    }
    const compliance = JSON.parse(readFileSync(join(directory, "02-compliance-matrix.json"), "utf8"));
    assert.ok(compliance.items.every((item: { evidence: string }) => item.evidence.length > 0));
    assert.ok(compliance.items.some((item: { status: string }) => item.status === "partial"));
    const estimate = JSON.parse(readFileSync(join(directory, "04-estimation.json"), "utf8"));
    assert.equal(estimate.evidenceType, "estimated");
    assert.equal(estimate.certificationClaimed, false);
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "PROPOSAL_DRAFT_AWAITING_APPROVAL");
    assert.equal(validation.externalWrites, false);
});

test("RFP workflow rejects unknown certifications and overwrites", t => {
    const directory = outputRoot(t);
    const unsafe = JSON.parse(readFileSync(rfp, "utf8"));
    unsafe.capabilities["REQ-2"].evidence = "";
    const unsafePath = join(directory, "rfp.json");
    writeFileSync(unsafePath, JSON.stringify(unsafe));
    const missing = spawnSync("python3", [proposalRunner, "--rfp", unsafePath, "--out", directory], { encoding: "utf8" });
    assert.equal(missing.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
    const complete = spawnSync("python3", [proposalRunner, "--rfp", rfp, "--out", directory], { encoding: "utf8" });
    assert.equal(complete.status, 0, complete.stderr);
    const before = readFileSync(join(directory, "01-requirements.json"), "utf8");
    const second = spawnSync("python3", [proposalRunner, "--rfp", rfp, "--out", directory], { encoding: "utf8" });
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-requirements.json"), "utf8"), before);
});

test("production transition exposes failed gates and never deploys automatically", t => {
    const directory = outputRoot(t);
    const result = spawnSync("python3", [transitionRunner, "--poc", poc, "--out", directory], { encoding: "utf8" });
    assert.equal(result.status, 1, result.stderr);
    for (const file of ["01-gap-analysis.json", "02-security-scalability.json", "03-resilience-deployment.json", "04-observability-rollback.json", "05-runbook.md", "06-handover.json", "07-approval.md", "validation.json"]) {
        assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
    }
    const gaps = JSON.parse(readFileSync(join(directory, "01-gap-analysis.json"), "utf8"));
    assert.ok(gaps.openGaps.includes("load-test"));
    const handover = JSON.parse(readFileSync(join(directory, "06-handover.json"), "utf8"));
    assert.equal(handover.productionReady, false);
    assert.equal(handover.approval.status, "pending");
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "TRANSITION_BLOCKED");
    assert.equal(validation.deploymentExecuted, false);
    assert.equal(validation.externalWrites, false);
});

test("transition readiness requires real evidence and cannot be inferred from a POC", t => {
    const directory = outputRoot(t);
    const candidate = JSON.parse(readFileSync(poc, "utf8"));
    candidate.evidence.loadTest.executed = true;
    candidate.poc.integrations = "tested-with-synthetic-provider";
    candidate.evidence.loadTest.report = "synthetic-load-report.json";
    candidate.evidence.rollbackTest.executed = true;
    candidate.evidence.rollbackTest.report = "synthetic-rollback-report.json";
    candidate.evidence.securityReview.executed = true;
    candidate.evidence.securityReview.report = "synthetic-security-report.json";
    const candidatePath = join(directory, "poc.json");
    writeFileSync(candidatePath, JSON.stringify(candidate));
    const result = spawnSync("python3", [transitionRunner, "--poc", candidatePath, "--out", directory], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
    assert.equal(validation.status, "TRANSITION_PLAN_COMPLETE_AWAITING_APPROVAL");
    assert.equal(validation.productionReady, false);
    assert.equal(validation.deploymentExecuted, false);
});

test("transition rejects missing evidence and preserves existing artifacts", t => {
    const directory = outputRoot(t);
    const missingPath = join(directory, "poc.json");
    writeFileSync(missingPath, JSON.stringify({ name: "incomplete" }));
    const missing = spawnSync("python3", [transitionRunner, "--poc", missingPath, "--out", directory], { encoding: "utf8" });
    assert.equal(missing.status, 1);
    assert.equal(existsSync(join(directory, "validation.json")), false);
    const blocked = spawnSync("python3", [transitionRunner, "--poc", poc, "--out", directory], { encoding: "utf8" });
    assert.equal(blocked.status, 1);
    const before = readFileSync(join(directory, "01-gap-analysis.json"), "utf8");
    const second = spawnSync("python3", [transitionRunner, "--poc", poc, "--out", directory], { encoding: "utf8" });
    assert.equal(second.status, 1);
    assert.equal(readFileSync(join(directory, "01-gap-analysis.json"), "utf8"), before);
});

test("validates presales, transition, workflows, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "enterprise/skills/presales/rfp-compliance",
        "enterprise/skills/presales/proposal-estimation",
        "enterprise/skills/presales/demo-objections",
        "enterprise/skills/production-transition/gap-analysis",
        "enterprise/skills/production-transition/operational-readiness",
        "enterprise/skills/production-transition/handover",
        "enterprise/workflows/rfp-to-technical-proposal",
        "enterprise/workflows/poc-to-production",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
});
