import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { beginTransaction } from "../../packages/cli/src/install.js";

const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
const digest = (value: string): string => createHash("sha256").update(value).digest("hex");
const serialized = (value: unknown): string => JSON.stringify(value, null, 2) + "\n";
const existing = ".kimi-code/skills/find-usage/SKILL.md";

function snapshot(directory: string): Record<string, string> {
    if (!existsSync(directory)) return {};
    const result: Record<string, string> = {};
    const visit = (current: string): void => {
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            const path = join(current, entry.name);
            const stat = lstatSync(path);
            const key = relative(directory, path);
            if (stat.isSymbolicLink()) result[key] = `link:${readlinkSync(path)}:${stat.mode}`;
            else if (stat.isDirectory()) visit(path);
            else if (stat.isFile()) result[key] = `file:${digest(readFileSync(path).toString())}:${stat.mode}`;
        }
    };
    visit(directory);
    return result;
}

function run(command: string, target: string, stateHome: string, approve = false) {
    return spawnSync(process.execPath, [cli, command, "--host", "kimi-code", "--target", target, ...(approve ? ["--yes"] : [])], { encoding: "utf8", env: { ...process.env, WEAVE_STATE_HOME: stateHome, PATH: "/usr/bin:/bin" } });
}

function transactionFixture(t: TestContext, outcome: "applied" | "recovered" = "recovered", completed = true) {
    const base = mkdtempSync(join(tmpdir(), "weave-diagnostics-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const target = join(base, "target");
    const stateHome = join(base, "state");
    assert.equal(run("install", target, stateHome, true).status, 0);
    const original = snapshot(target);
    const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
    const nextLock = { ...lock, ownedFiles: { ...lock.ownedFiles, [existing]: digest("updated\n") } };
    const previous = process.env.WEAVE_STATE_HOME;
    process.env.WEAVE_STATE_HOME = stateHome;
    let transaction;
    try {
        transaction = beginTransaction({ target, host: "kimi-code", operation: "update", files: [{ path: existing, action: "write", afterHash: digest("updated\n") }], previousLock: lock, nextLock });
    } finally {
        if (previous === undefined) delete process.env.WEAVE_STATE_HOME;
        else process.env.WEAVE_STATE_HOME = previous;
    }
    if (outcome === "applied") {
        writeFileSync(join(target, existing), "updated\n");
        writeFileSync(join(target, ".weave/lock.json"), serialized(nextLock));
    }
    const main = join(stateHome, "transactions", transaction.installationId, `${transaction.transactionId}.json`);
    const record = JSON.parse(readFileSync(main, "utf8"));
    if (completed) {
        record.status = "completed";
        record.outcome = outcome;
        writeFileSync(main, JSON.stringify(record));
    }
    return { base, target, stateHome, transaction, record, main, original, temporary: join(stateHome, transaction.recordTemporaryPath) };
}

function orphanFixture(t: TestContext, outcome: "applied" | "recovered" = "recovered") {
    const fixture = transactionFixture(t, outcome);
    rmSync(join(fixture.target, ".weave/recovery"), { recursive: true, force: true });
    const identityPath = join(fixture.target, ".weave/installation.json");
    const identity = JSON.parse(readFileSync(identityPath, "utf8"));
    writeFileSync(identityPath, serialized({ ...identity, activeTransactionId: null }));
    writeFileSync(fixture.temporary, serialized(fixture.record), { mode: 0o600 });
    rmSync(fixture.main);
    return fixture;
}

function doctor(target: string, stateHome: string): { result: ReturnType<typeof run>; output: any } {
    const result = run("doctor", target, stateHome);
    assert.equal(result.status, 0, result.stderr);
    return { result, output: JSON.parse(result.stdout) };
}

test("doctor distinguishes no action, automatic recovery, and manual review without mutations", t => {
    const empty = mkdtempSync(join(tmpdir(), "weave-diagnostics-empty-"));
    t.after(() => rmSync(empty, { recursive: true, force: true }));
    const emptyBefore = snapshot(empty);
    const none = doctor(join(empty, "target"), join(empty, "state"));
    assert.equal(none.output.recoveryStatus, "none");
    assert.equal(none.output.recoveryRequired, false);
    assert.equal(none.output.manualReviewRequired, false);
    assert.deepEqual(snapshot(empty), emptyBefore);

    const active = transactionFixture(t, "applied");
    const activeBefore = snapshot(active.base);
    const activeOutput = doctor(active.target, active.stateHome).output;
    assert.equal(activeOutput.recoveryStatus, "recovery-required");
    assert.equal(activeOutput.recoveryRequired, true);
    assert.equal(activeOutput.manualReviewRequired, false);
    assert.deepEqual(snapshot(active.base), activeBefore);

    const mainBacked = transactionFixture(t, "applied");
    rmSync(join(mainBacked.target, ".weave/recovery"), { recursive: true, force: true });
    const mainBefore = snapshot(mainBacked.base);
    const mainOutput = doctor(mainBacked.target, mainBacked.stateHome).output;
    assert.equal(mainOutput.recoveryStatus, "recovery-required");
    assert.equal(mainOutput.recoveryRequired, true);
    assert.equal(mainOutput.manualReviewRequired, false);
    assert.deepEqual(snapshot(mainBacked.base), mainBefore);

    const orphan = orphanFixture(t);
    const orphanBefore = snapshot(orphan.base);
    const orphanOutput = doctor(orphan.target, orphan.stateHome).output;
    assert.equal(orphanOutput.recoveryStatus, "manual-review-required");
    assert.equal(orphanOutput.recoveryRequired, false);
    assert.equal(orphanOutput.manualReviewRequired, true);
    assert.equal(orphanOutput.recoveryDiagnostic.includes(orphan.temporary), true);
    assert.deepEqual(snapshot(orphan.base), orphanBefore);
});

test("genuine active applying transaction is recovery-required while unrelated orphans remain manual review", t => {
    const fixture = transactionFixture(t, "applied", false);
    assert.equal(fixture.record.status, "applying");
    assert.equal(existsSync(join(fixture.target, ".weave/recovery/active.json")), true);
    const before = snapshot(fixture.base);
    for (let attempt = 0; attempt < 2; attempt++) {
        const output = doctor(fixture.target, fixture.stateHome).output;
        assert.equal(output.recoveryRequired, true);
        assert.equal(output.manualReviewRequired, false);
        assert.equal(output.recoveryStatus, "recovery-required");
    }
    assert.deepEqual(snapshot(fixture.base), before);

    const transactionId = randomUUID();
    const orphan = { ...fixture.record, status: "completed", outcome: "recovered", transactionId, journalTemporaryPath: `.weave/recovery/active.json.weave-${transactionId}.tmp`, installationTemporaryPath: `.weave/installation.json.weave-${transactionId}.tmp`, lockTemporaryPath: `.weave/lock.json.weave-${transactionId}.tmp`, recordTemporaryPath: `transactions/${fixture.transaction.installationId}/${transactionId}.tmp` };
    const orphanPath = join(fixture.stateHome, orphan.recordTemporaryPath);
    writeFileSync(orphanPath, serialized(orphan), { mode: 0o600 });
    const combinedBefore = snapshot(fixture.base);
    const combined = doctor(fixture.target, fixture.stateHome).output;
    assert.equal(combined.recoveryRequired, true);
    assert.equal(combined.manualReviewRequired, true);
    assert.equal(combined.recoveryStatus, "manual-review-required");
    assert.deepEqual(snapshot(fixture.base), combinedBefore);

    const recovered = run("recover", fixture.target, fixture.stateHome, true);
    assert.equal(recovered.status, 0, recovered.stderr);
    assert.deepEqual(snapshot(fixture.target), fixture.original);
    assert.ok(existsSync(orphanPath));
    const after = doctor(fixture.target, fixture.stateHome).output;
    assert.equal(after.recoveryRequired, false);
    assert.equal(after.manualReviewRequired, true);
    assert.equal(after.recoveryStatus, "manual-review-required");
});

test("journal-less applying main requires manual review without mutations", t => {
    const fixture = transactionFixture(t, "recovered", false);
    rmSync(join(fixture.target, ".weave/recovery"), { recursive: true, force: true });
    const before = snapshot(fixture.base);
    const output = doctor(fixture.target, fixture.stateHome).output;
    assert.equal(output.recoveryRequired, false);
    assert.equal(output.manualReviewRequired, true);
    assert.equal(output.recoveryStatus, "manual-review-required");
    assert.deepEqual(snapshot(fixture.base), before);
});

test("doctor detects every exact-layout orphan category read-only and recovery preserves it", t => {
    for (const scenario of ["valid-applied", "valid-recovered", "beforeHash", "afterHash", "nextLockHash", "transactionId", "installationId", "malformed", "symlink", "permissions", "multiple"]) {
        const fixture = orphanFixture(t, scenario === "valid-applied" ? "applied" : "recovered");
        const artifactPaths = [fixture.temporary];
        if (["beforeHash", "afterHash"].includes(scenario)) {
            const modified = { ...fixture.record, files: [{ ...fixture.record.files[0], [scenario]: digest("modified\n") }] };
            writeFileSync(fixture.temporary, serialized(modified), { mode: 0o600 });
        }
        if (scenario === "nextLockHash") writeFileSync(fixture.temporary, serialized({ ...fixture.record, nextLockHash: digest("modified\n") }), { mode: 0o600 });
        if (["transactionId", "installationId"].includes(scenario)) writeFileSync(fixture.temporary, serialized({ ...fixture.record, [scenario]: randomUUID() }), { mode: 0o600 });
        if (scenario === "malformed") writeFileSync(fixture.temporary, "not json\n", { mode: 0o600 });
        if (scenario === "symlink") {
            rmSync(fixture.temporary);
            const external = join(fixture.base, "external");
            writeFileSync(external, serialized(fixture.record), { mode: 0o600 });
            symlinkSync(external, fixture.temporary);
        }
        if (scenario === "permissions") chmodSync(fixture.temporary, 0o644);
        if (scenario === "multiple") {
            const transactionId = randomUUID();
            const second = { ...fixture.record, transactionId, journalTemporaryPath: `.weave/recovery/active.json.weave-${transactionId}.tmp`, installationTemporaryPath: `.weave/installation.json.weave-${transactionId}.tmp`, lockTemporaryPath: `.weave/lock.json.weave-${transactionId}.tmp`, recordTemporaryPath: `transactions/${fixture.transaction.installationId}/${transactionId}.tmp` };
            const secondPath = join(fixture.stateHome, second.recordTemporaryPath);
            artifactPaths.push(secondPath);
            writeFileSync(secondPath, serialized(second), { mode: 0o600 });
        }
        const before = snapshot(fixture.base);
        const output = doctor(fixture.target, fixture.stateHome).output;
        assert.equal(output.recoveryStatus, "manual-review-required", scenario);
        assert.equal(output.manualReviewRequired, true, scenario);
        assert.equal(output.recoveryRequired, false, scenario);
        assert.deepEqual(snapshot(fixture.base), before, `${scenario}: doctor mutated content`);
        const first = run("recover", fixture.target, fixture.stateHome, true);
        const repeated = run("recover", fixture.target, fixture.stateHome, true);
        assert.equal(first.status, 1, `${scenario}: ${first.stdout}`);
        assert.equal(repeated.status, 1, scenario);
        assert.match(first.stderr, /manual review/i, scenario);
        assert.ok(artifactPaths.some(path => first.stderr.includes(path)), `${scenario}: missing exact artifact path: ${first.stderr}`);
        assert.match(first.stderr, /trusted transaction history/i, scenario);
        assert.deepEqual(snapshot(fixture.base), before, `${scenario}: recovery mutated content`);
    }
});

test("doctor reports protected manual review independently of an active project journal", t => {
    const fixture = transactionFixture(t, "applied");
    const transactionId = randomUUID();
    const orphan = { ...fixture.record, transactionId, journalTemporaryPath: `.weave/recovery/active.json.weave-${transactionId}.tmp`, installationTemporaryPath: `.weave/installation.json.weave-${transactionId}.tmp`, lockTemporaryPath: `.weave/lock.json.weave-${transactionId}.tmp`, recordTemporaryPath: `transactions/${fixture.transaction.installationId}/${transactionId}.tmp` };
    writeFileSync(join(fixture.stateHome, orphan.recordTemporaryPath), serialized(orphan), { mode: 0o600 });
    const before = snapshot(fixture.base);
    const output = doctor(fixture.target, fixture.stateHome).output;
    assert.equal(output.recoveryRequired, true);
    assert.equal(output.manualReviewRequired, true);
    assert.equal(output.recoveryStatus, "manual-review-required");
    assert.deepEqual(snapshot(fixture.base), before);
});

test("malformed orphan recovery preserves the parser cause without suggesting artifact edits or deletion", t => {
    const fixture = orphanFixture(t);
    const marker = "SENSITIVE_MARKER_SYNTHETIC";
    writeFileSync(fixture.temporary, `${marker}\nnot json\n`, { mode: 0o600 });
    const before = snapshot(fixture.base);
    const result = run("recover", fixture.target, fixture.stateHome, true);
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(fixture.temporary));
    assert.match(result.stderr, /manual review/i);
    assert.match(result.stderr, /Invalid JSON|Unexpected token/i);
    assert.doesNotMatch(result.stderr, /SENSITIVE|MARKER|not json/i);
    assert.doesNotMatch(result.stderr, /\b(?:edit|delete|remove)\b/i);
    assert.deepEqual(snapshot(fixture.base), before);
});
