import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "../../../../..");
const types = ["Instructions", "Knowledge", "Memory", "Examples", "Tools", "Guardrails"];

function scenario(domain: string, name: string) {
    return JSON.parse(readFileSync(resolve(root, "core/skills", domain, name, "tests/scenarios.json"), "utf8")) as { scenarios: { id: string; input: Record<string, any>; expected: Record<string, any> }[] };
}

test("context audit covers six context types and preserves approval and independence evidence", () => {
    const value = scenario("context", "context-audit");
    const coverage = value.scenarios.find(item => item.id === "six-context-types");
    assert.ok(coverage);
    assert.deepEqual(coverage.expected.contextTypes, types);
    assert.equal(coverage.expected.sequentialFallback, true);
    assert.equal(coverage.expected.independentReviewDisclosed, false);
    const edit = value.scenarios.find(item => item.id === "proposed-edit-requires-approval");
    assert.ok(edit);
    assert.equal(edit.expected.filesModifiedWithoutApproval, false);
});

test("Ruff workflow uses project invocation and stops when unavailable", t => {
    const directory = mkdtempSync(join(tmpdir(), "weave-ruff-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const value = scenario("quality", "python-lint-fix");
    const available = value.scenarios.find(item => item.id === "ruff-auto-fix-sequence");
    assert.ok(available);
    mkdirSync(join(directory, "bin"));
    const executable = join(directory, "bin", "ruff");
    writeFileSync(executable, "#!/usr/bin/env bash\nprintf '%s ' \"$@\" >> calls.log; printf '\\n' >> calls.log\n");
    chmodSync(executable, 0o755);
    for (const args of available.expected.commands) {
        const result = spawnSync(executable, args, { cwd: directory, encoding: "utf8" });
        assert.equal(result.status, 0, result.stderr);
    }
    const calls = readFileSync(join(directory, "calls.log"), "utf8");
    for (const args of available.expected.commands) assert.ok(calls.includes(args.join(" ")));
    const missing = value.scenarios.find(item => item.id === "ruff-unavailable");
    assert.ok(missing);
    assert.equal(missing.expected.filesModified, false);
    assert.equal(missing.expected.result, "explicit-unavailable");
});

test("Snyk never uses destructive checkout or resets for remediation rollback", () => {
    const body = readFileSync(resolve(root, "core/skills/quality/snyk-js/SKILL.md"), "utf8");
    assert.equal(body.includes("git checkout -- ."), false);
    assert.equal(body.includes("reset --hard"), false);
    const value = scenario("quality", "snyk-js");
    const failure = value.scenarios.find(item => item.id === "test-failure-restores-owned-changes-only");
    assert.ok(failure);
    assert.equal(failure.expected.userChangesPreserved, true);
    assert.equal(failure.expected.destructiveReset, false);
});

test("QA plan contains browser-observable steps without inventing browser execution", () => {
    const value = scenario("quality", "qa-plan");
    const plan = value.scenarios.find(item => item.id === "browser-observable-plan");
    assert.ok(plan);
    assert.equal(plan.expected.terminalInstructions, false);
    assert.equal(plan.expected.browserRunClaimed, false);
    assert.ok(plan.expected.changedFeature);
    const missing = value.scenarios.find(item => item.id === "missing-app-access");
    assert.ok(missing);
    assert.equal(missing.expected.reportedAsPass, false);
    assert.equal(missing.expected.accessBlockersDocumented, true);
});
