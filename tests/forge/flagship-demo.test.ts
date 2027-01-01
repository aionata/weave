import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "../../../../..");
const demo = resolve(root, "tests/fixtures/queueless");
const runner = resolve(demo, "scripts/run-demo.py");

test("executes the QueueLess demo with implementation, security, deployment, and handover evidence", (t: TestContext) => {
    const directory = mkdtempSync(join(tmpdir(), "weave-demo-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const result = spawnSync("python3", [runner, "--out", directory], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    const execution = JSON.parse(readFileSync(join(directory, "execution.json"), "utf8")) as { status: string; implementationExecuted: boolean; deploymentExecuted: boolean; externalWrites: boolean; approval: { status: string }; checks: { result: string }[]; invokedCapabilities: { id: string }[] };
    assert.equal(execution.status, "DEMO_COMPLETE_NOT_PRODUCTION_DELIVERED");
    assert.equal(execution.implementationExecuted, true);
    assert.equal(execution.deploymentExecuted, false);
    assert.equal(execution.externalWrites, false);
    assert.equal(execution.approval.status, "not-recorded");
    assert.ok(execution.checks.every(item => item.result === "passed"));
    const invoked = execution.invokedCapabilities.map(item => item.id);
    for (const id of ["weave.discovery.client-brief-analysis", "weave.requirements.product-requirements", "weave.fullstack.application-architecture", "weave.fullstack.backend-reliability", "weave.testing.tdd-failing-test", "weave.testing.tdd-make-it-pass", "weave.testing.tdd-refactor", "weave.review.review-for-regressions", "weave.quality.qa-plan", "weave.platform.dockerfile-guidelines", "weave.delivery.client-handover"]) {
        assert.ok(invoked.includes(id), id);
    }
    for (const file of ["brief.md", "prd.md", "architecture.md", "app.py", "Dockerfile", "deployment-plan.md", "security-review.md", "handover.md", "README.md"]) {
        assert.equal(existsSync(resolve(demo, file)), true, file);
    }
});
