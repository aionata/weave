import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { beginTransaction, ensureInstallation } from "../../packages/cli/src/install.js";

const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
const digest = (value: Buffer | string): string => createHash("sha256").update(value).digest("hex");
const serialized = (value: unknown): string => JSON.stringify(value, null, 2) + "\n";
const host = "kimi-code" as const;
const existing = ".kimi-code/skills/find-usage/SKILL.md";
const added = ".kimi-code/skills/find-usage/examples/added.md";

function temporary(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-outcome-integrity-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

function snapshot(directory: string): Record<string, string> {
    if (!existsSync(directory)) return {};
    const result: Record<string, string> = {};
    const visit = (current: string): void => {
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            const path = join(current, entry.name);
            if (entry.isDirectory()) visit(path);
            else if (entry.isFile()) result[relative(directory, path)] = digest(readFileSync(path));
        }
    };
    visit(directory);
    return result;
}

function run(command: string, target: string, stateHome: string, extra: string[] = []) {
    return spawnSync("node", [cli, command, "--host", host, "--target", target, "--yes", ...extra], { encoding: "utf8", env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
}

function install(target: string, stateHome: string): void {
    const result = run("install", target, stateHome, ["--id", "weave.design.find-usage"]);
    assert.equal(result.status, 0, result.stderr);
}

function recordPath(stateHome: string, transaction: any): string {
    return join(stateHome, "transactions", transaction.installationId, `${transaction.transactionId}.json`);
}

function setRecord(stateHome: string, transaction: any, changes: Record<string, unknown>): any {
    const path = recordPath(stateHome, transaction);
    const record = { ...JSON.parse(readFileSync(path, "utf8")), ...changes };
    writeFileSync(path, JSON.stringify(record));
    return record;
}

function interruptedUpdate(t: TestContext): { base: string; target: string; stateHome: string; transaction: any; original: Record<string, string> } {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "state");
    install(target, stateHome);
    const original = snapshot(target);
    const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
    const previous = process.env.WEAVE_STATE_HOME;
    process.env.WEAVE_STATE_HOME = stateHome;
    let transaction;
    try {
        transaction = beginTransaction({
            target,
            host,
            operation: "update",
            files: [
                { path: existing, action: "write", afterHash: digest("updated existing\n") },
                { path: added, action: "write", afterHash: digest("added file\n") },
            ],
            previousLock: lock,
            nextLock: { ...lock },
        });
    } finally {
        if (previous === undefined) delete process.env.WEAVE_STATE_HOME;
        else process.env.WEAVE_STATE_HOME = previous;
    }
    writeFileSync(join(target, existing), "updated existing\n");
    writeFileSync(join(target, added), "added file\n");
    return { base, target, stateHome, transaction, original };
}

function restoreUpdate(fixture: ReturnType<typeof interruptedUpdate>): void {
    const { target, transaction } = fixture;
    for (const file of transaction.files) {
        if (file.existed) cpSync(join(target, ".weave/recovery/files", file.path), join(target, file.path));
        else rmSync(join(target, file.path), { force: true });
    }
    cpSync(join(target, ".weave/recovery/lock.json"), join(target, ".weave/lock.json"));
}

function expectRejectedWithoutChanges(fixture: { base: string; target: string; stateHome: string; transaction: any }): void {
    const before = snapshot(fixture.base);
    const result = run("recover", fixture.target, fixture.stateHome);
    assert.equal(result.status, 1, result.stdout);
    assert.deepEqual(snapshot(fixture.base), before, result.stderr);
    assert.ok(existsSync(join(fixture.target, ".weave/recovery/active.json")) || existsSync(recordPath(fixture.stateHome, fixture.transaction)));
}

test("completed applied updates reject substituted, missing, and inconsistent outcomes without rollback", t => {
    for (const scenario of ["recovered", "missing", "identity", "hash"]) {
        const fixture = interruptedUpdate(t);
        setRecord(fixture.stateHome, fixture.transaction, { status: "completed", outcome: "applied" });
        if (scenario === "recovered") setRecord(fixture.stateHome, fixture.transaction, { outcome: "recovered" });
        if (scenario === "missing") {
            const path = recordPath(fixture.stateHome, fixture.transaction);
            const record = JSON.parse(readFileSync(path, "utf8"));
            delete record.outcome;
            writeFileSync(path, JSON.stringify(record));
        }
        if (scenario === "identity") setRecord(fixture.stateHome, fixture.transaction, { outcome: "recovered", transactionId: randomUUID() });
        if (scenario === "hash") {
            const path = recordPath(fixture.stateHome, fixture.transaction);
            const record = JSON.parse(readFileSync(path, "utf8"));
            record.outcome = "recovered";
            record.files[0].afterHash = digest("inconsistent output\n");
            writeFileSync(path, JSON.stringify(record));
        }
        expectRejectedWithoutChanges(fixture);
        assert.equal(readFileSync(join(fixture.target, existing), "utf8"), "updated existing\n");
        assert.equal(readFileSync(join(fixture.target, added), "utf8"), "added file\n");
        assert.ok(existsSync(recordPath(fixture.stateHome, fixture.transaction)));
    }
});

test("completed recovered updates reject applied, missing, unknown, applying, and journal-disagreement outcomes", t => {
    for (const scenario of ["applied", "missing", "unknown", "applying", "journal-outcome"]) {
        const fixture = interruptedUpdate(t);
        restoreUpdate(fixture);
        setRecord(fixture.stateHome, fixture.transaction, { status: "completed", outcome: "recovered" });
        if (scenario === "applied") setRecord(fixture.stateHome, fixture.transaction, { outcome: "applied" });
        if (scenario === "missing" || scenario === "unknown" || scenario === "applying") {
            const path = recordPath(fixture.stateHome, fixture.transaction);
            const record = JSON.parse(readFileSync(path, "utf8"));
            if (scenario === "missing") delete record.outcome;
            if (scenario === "unknown") record.outcome = "unknown";
            if (scenario === "applying") record.status = "applying";
            writeFileSync(path, JSON.stringify(record));
        }
        if (scenario === "journal-outcome") {
            const path = join(fixture.target, ".weave/recovery/active.json");
            const journal = JSON.parse(readFileSync(path, "utf8"));
            journal.outcome = "applied";
            writeFileSync(path, JSON.stringify(journal));
        }
        const recovered = snapshot(fixture.target);
        expectRejectedWithoutChanges(fixture);
        assert.deepEqual(snapshot(fixture.target), recovered);
        assert.ok(existsSync(recordPath(fixture.stateHome, fixture.transaction)));
    }
});

test("journal-less completed outcomes must be explicit and prove their declared state", t => {
    for (const outcome of ["applied", "recovered"]) {
        const fixture = interruptedUpdate(t);
        if (outcome === "recovered") restoreUpdate(fixture);
        setRecord(fixture.stateHome, fixture.transaction, { status: "completed", outcome });
        rmSync(join(fixture.target, ".weave/recovery"), { recursive: true, force: true });
        const expected = snapshot(fixture.target);
        const result = run("recover", fixture.target, fixture.stateHome);
        assert.equal(result.status, 0, result.stderr);
        const targetAfter = snapshot(fixture.target);
        const installation = JSON.parse(readFileSync(join(fixture.target, ".weave/installation.json"), "utf8"));
        assert.equal(installation.activeTransactionId, null);
        assert.equal(targetAfter[existing], expected[existing]);
        assert.equal(targetAfter[added], expected[added]);
        assert.equal(existsSync(recordPath(fixture.stateHome, fixture.transaction)), false);

        const ambiguous = interruptedUpdate(t);
        if (outcome === "recovered") restoreUpdate(ambiguous);
        const path = recordPath(ambiguous.stateHome, ambiguous.transaction);
        setRecord(ambiguous.stateHome, ambiguous.transaction, { status: "completed", outcome });
        const value = JSON.parse(readFileSync(path, "utf8"));
        delete value.outcome;
        writeFileSync(path, JSON.stringify(value));
        rmSync(join(ambiguous.target, ".weave/recovery"), { recursive: true, force: true });
        expectRejectedWithoutChanges(ambiguous);
    }
});

test("unknown protected temporaries fail before journal, record, or identity cleanup for both outcomes", t => {
    for (const outcome of ["applied", "recovered"]) {
        for (const journalLess of [false, true]) {
            const fixture = interruptedUpdate(t);
            if (outcome === "recovered") restoreUpdate(fixture);
            setRecord(fixture.stateHome, fixture.transaction, { status: "completed", outcome });
            if (journalLess) rmSync(join(fixture.target, ".weave/recovery"), { recursive: true, force: true });
            const temporary = join(fixture.stateHome, fixture.transaction.recordTemporaryPath);
            writeFileSync(temporary, "unrecognized protected temporary\n", { mode: 0o600 });
            const before = snapshot(fixture.base);
            const result = run("recover", fixture.target, fixture.stateHome);
            assert.equal(result.status, 1, `${outcome}/${journalLess}: ${result.stdout}`);
            assert.deepEqual(snapshot(fixture.base), before, `${outcome}/${journalLess}: ${result.stderr}`);
            assert.equal(readFileSync(temporary, "utf8"), "unrecognized protected temporary\n");
            assert.ok(existsSync(recordPath(fixture.stateHome, fixture.transaction)));
            const installation = JSON.parse(readFileSync(join(fixture.target, ".weave/installation.json"), "utf8"));
            assert.equal(installation.activeTransactionId, fixture.transaction.transactionId);
        }
    }
});

test("symlinked protected temporaries fail closed while valid temporaries finalize", t => {
    const linked = interruptedUpdate(t);
    restoreUpdate(linked);
    setRecord(linked.stateHome, linked.transaction, { status: "completed", outcome: "recovered" });
    rmSync(join(linked.target, ".weave/recovery"), { recursive: true, force: true });
    const external = join(linked.base, "external");
    writeFileSync(external, "external\n");
    const link = join(linked.stateHome, linked.transaction.recordTemporaryPath);
    symlinkSync(external, link);
    expectRejectedWithoutChanges(linked);
    assert.equal(readFileSync(external, "utf8"), "external\n");

    const valid = interruptedUpdate(t);
    restoreUpdate(valid);
    const record = setRecord(valid.stateHome, valid.transaction, { status: "completed", outcome: "recovered" });
    rmSync(join(valid.target, ".weave/recovery"), { recursive: true, force: true });
    const temporary = join(valid.stateHome, valid.transaction.recordTemporaryPath);
    writeFileSync(temporary, serialized(record), { mode: 0o600 });
    const result = run("recover", valid.target, valid.stateHome);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(temporary), false);
    assert.equal(existsSync(recordPath(valid.stateHome, valid.transaction)), false);
});

function firstInstall(t: TestContext, outcome: "applied" | "recovered", journalLess: boolean) {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "state");
    const transactionId = randomUUID();
    const installation = ensureInstallation(target, host, transactionId);
    const nextLock = { schemaVersion: "weave.install-lock/v1" as const, host, installationId: installation.value.installationId, capabilities: { "weave.design.find-usage": "1.0.0" }, ownedFiles: { [existing]: digest("first install\n") } };
    const previous = process.env.WEAVE_STATE_HOME;
    process.env.WEAVE_STATE_HOME = stateHome;
    let transaction;
    try {
        transaction = beginTransaction({ target, host, operation: "install", files: [{ path: existing, action: "write", afterHash: digest("first install\n") }], previousLock: null, nextLock, transactionId, installationExisted: false });
    } finally {
        if (previous === undefined) delete process.env.WEAVE_STATE_HOME;
        else process.env.WEAVE_STATE_HOME = previous;
    }
    if (outcome === "applied") {
        mkdirSync(join(target, existing, ".."), { recursive: true });
        writeFileSync(join(target, existing), "first install\n");
        writeFileSync(join(target, ".weave/lock.json"), serialized(nextLock));
    }
    setRecord(stateHome, transaction, { status: "completed", outcome });
    if (journalLess) rmSync(join(target, ".weave/recovery"), { recursive: true, force: true });
    return { base, target, stateHome, transaction, installationId: installation.value.installationId };
}

test("completed first installs preserve applied identity and remove recovered identity for active and journal-less states", t => {
    for (const outcome of ["applied", "recovered"] as const) {
        for (const journalLess of [false, true]) {
            const fixture = firstInstall(t, outcome, journalLess);
            const result = run("recover", fixture.target, fixture.stateHome);
            assert.equal(result.status, 0, `${outcome}/${journalLess}: ${result.stderr}`);
            const identityPath = join(fixture.target, ".weave/installation.json");
            if (outcome === "applied") {
                assert.ok(existsSync(identityPath));
                const identity = JSON.parse(readFileSync(identityPath, "utf8"));
                assert.equal(identity.installationId, fixture.installationId);
                assert.equal(identity.activeTransactionId, null);
                assert.equal(readFileSync(join(fixture.target, existing), "utf8"), "first install\n");
                assert.ok(existsSync(join(fixture.target, ".weave/lock.json")));
                const repeated = run("recover", fixture.target, fixture.stateHome);
                assert.equal(repeated.status, 0, repeated.stderr);
                const update = run("update", fixture.target, fixture.stateHome, ["--id", "weave.design.find-usage"]);
                assert.equal(update.status, 0, update.stderr);
            } else {
                assert.equal(existsSync(identityPath), false);
                assert.equal(existsSync(join(fixture.target, ".weave/lock.json")), false);
                assert.equal(existsSync(join(fixture.target, existing)), false);
            }
            assert.equal(existsSync(recordPath(fixture.stateHome, fixture.transaction)), false);
        }
    }
});

test("completed uninstalls finalize applied and recovered states with correct identity lifecycle", t => {
    for (const outcome of ["applied", "recovered"] as const) {
        for (const journalLess of [false, true]) {
            const base = temporary(t);
            const target = join(base, "target");
            const stateHome = join(base, "state");
            install(target, stateHome);
            const original = snapshot(target);
            const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
            const previous = process.env.WEAVE_STATE_HOME;
            process.env.WEAVE_STATE_HOME = stateHome;
            let transaction;
            try {
                transaction = beginTransaction({ target, host, operation: "uninstall", files: Object.keys(lock.ownedFiles).sort().map(path => ({ path, action: "remove" as const, afterHash: null })), previousLock: lock, nextLock: null });
            } finally {
                if (previous === undefined) delete process.env.WEAVE_STATE_HOME;
                else process.env.WEAVE_STATE_HOME = previous;
            }
            if (outcome === "applied") {
                for (const path of Object.keys(lock.ownedFiles)) rmSync(join(target, path), { force: true });
                rmSync(join(target, ".weave/lock.json"));
            }
            setRecord(stateHome, transaction, { status: "completed", outcome });
            if (journalLess) {
                rmSync(join(target, ".weave/recovery"), { recursive: true, force: true });
                if (outcome === "applied") rmSync(join(target, ".weave/installation.json"));
            }
            const result = run("recover", target, stateHome);
            assert.equal(result.status, 0, `${outcome}/${journalLess}: ${result.stderr}`);
            assert.equal(existsSync(recordPath(stateHome, transaction)), false);
            if (outcome === "applied") {
                assert.equal(existsSync(join(target, ".weave/installation.json")), false);
                assert.equal(existsSync(join(target, ".weave/lock.json")), false);
                for (const path of Object.keys(lock.ownedFiles)) assert.equal(existsSync(join(target, path)), false);
                assert.equal(run("install", target, stateHome, ["--id", "weave.design.find-usage"]).status, 0);
            } else {
                assert.deepEqual(snapshot(target), original);
                const identity = JSON.parse(readFileSync(join(target, ".weave/installation.json"), "utf8"));
                assert.equal(identity.activeTransactionId, null);
                const beforeRepeat = snapshot(base);
                assert.equal(run("recover", target, stateHome).status, 0);
                assert.deepEqual(snapshot(base), beforeRepeat);
            }
        }
    }
});

test("conflicting completed temporary outcomes fail before evidence mutation in active and journal-less states", t => {
    for (const outcome of ["applied", "recovered"] as const) {
        for (const journalLess of [false, true]) {
            const fixture = interruptedUpdate(t);
            if (outcome === "recovered") restoreUpdate(fixture);
            setRecord(fixture.stateHome, fixture.transaction, { status: "completed", outcome });
            if (journalLess) rmSync(join(fixture.target, ".weave/recovery"), { recursive: true, force: true });
            const temporary = join(fixture.stateHome, fixture.transaction.recordTemporaryPath);
            const record = JSON.parse(readFileSync(recordPath(fixture.stateHome, fixture.transaction), "utf8"));
            writeFileSync(temporary, serialized({ ...record, outcome: outcome === "applied" ? "recovered" : "applied" }), { mode: 0o600 });
            const before = snapshot(fixture.base);
            const result = run("recover", fixture.target, fixture.stateHome);
            assert.equal(result.status, 1, `${outcome}/${journalLess}: ${result.stdout}`);
            assert.deepEqual(snapshot(fixture.base), before, `${outcome}/${journalLess}: ${result.stderr}`);
            assert.ok(existsSync(temporary));
            assert.ok(existsSync(recordPath(fixture.stateHome, fixture.transaction)));
            assert.equal(JSON.parse(readFileSync(join(fixture.target, ".weave/installation.json"), "utf8")).activeTransactionId, fixture.transaction.transactionId);
        }
    }
});

test("main-less exact protected temporaries require manual review and remain preserved", t => {
    for (const outcome of ["applied", "recovered"] as const) {
        const fixture = interruptedUpdate(t);
        if (outcome === "recovered") restoreUpdate(fixture);
        const record = setRecord(fixture.stateHome, fixture.transaction, { status: "completed", outcome });
        rmSync(join(fixture.target, ".weave/recovery"), { recursive: true, force: true });
        const identityPath = join(fixture.target, ".weave/installation.json");
        const identity = JSON.parse(readFileSync(identityPath, "utf8"));
        writeFileSync(identityPath, serialized({ ...identity, activeTransactionId: null }));
        const temporary = join(fixture.stateHome, fixture.transaction.recordTemporaryPath);
        writeFileSync(temporary, serialized(record), { mode: 0o600 });
        rmSync(recordPath(fixture.stateHome, fixture.transaction));
        const before = snapshot(fixture.base);
        const result = run("recover", fixture.target, fixture.stateHome);
        assert.equal(result.status, 1, `${outcome}: ${result.stdout}`);
        assert.match(result.stderr, /manual review|manual recovery/i);
        assert.deepEqual(snapshot(fixture.base), before);
        assert.ok(existsSync(temporary));
        const repeated = run("recover", fixture.target, fixture.stateHome);
        assert.equal(repeated.status, 1);
        assert.deepEqual(snapshot(fixture.base), before);
    }
});

test("unknown or state-inconsistent orphaned protected temporaries require review and remain preserved", t => {
    for (const scenario of ["malformed", "wrong-outcome", "beforeHash", "afterHash", "nextLockHash"]) {
        const fixture = interruptedUpdate(t);
        restoreUpdate(fixture);
        const record = setRecord(fixture.stateHome, fixture.transaction, { status: "completed", outcome: "recovered" });
        rmSync(join(fixture.target, ".weave/recovery"), { recursive: true, force: true });
        const identityPath = join(fixture.target, ".weave/installation.json");
        const identity = JSON.parse(readFileSync(identityPath, "utf8"));
        writeFileSync(identityPath, serialized({ ...identity, activeTransactionId: null }));
        const temporary = join(fixture.stateHome, fixture.transaction.recordTemporaryPath);
        const modified = scenario === "malformed" ? null : scenario === "wrong-outcome" ? { ...record, outcome: "applied" } : { ...record, files: record.files.map((file: any) => ({ ...file })) };
        if (modified && ["beforeHash", "afterHash", "nextLockHash"].includes(scenario)) {
            if (scenario === "nextLockHash") modified.nextLockHash = digest("modified lock plan\n");
            else modified.files[0][scenario] = digest(`modified ${scenario}\n`);
        }
        writeFileSync(temporary, modified ? serialized(modified) : "not a transaction\n", { mode: 0o600 });
        rmSync(recordPath(fixture.stateHome, fixture.transaction));
        const before = snapshot(fixture.base);
        const result = run("recover", fixture.target, fixture.stateHome);
        assert.equal(result.status, 1, result.stdout);
        assert.deepEqual(snapshot(fixture.base), before);
        assert.ok(existsSync(temporary));
    }
});


const finalizationHook = String.raw`
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const boundary = process.env.WEAVE_TEST_FINALIZATION;
let committed = false;
let finalizing = false;
let recordPath = null;
let recordTemporary = null;
const stop = () => { process.kill(process.pid, "SIGKILL"); while (true) {} };
const rename = fs.renameSync;
fs.renameSync = function (from, to) {
    const result = rename.apply(this, arguments);
    if (String(from).includes("/transactions/") && String(from).endsWith(".tmp") && String(to).endsWith(".json")) {
        const record = JSON.parse(fs.readFileSync(to, "utf8"));
        if (record.status === "completed" && record.outcome) {
            committed = true;
            recordPath = String(to);
            recordTemporary = recordPath.slice(0, -5) + ".tmp";
            if (boundary === "record-commit") stop();
        }
    }
    if (committed && String(to).endsWith("/.weave/installation.json") && JSON.parse(fs.readFileSync(to, "utf8")).activeTransactionId === null) {
        finalizing = true;
        if (boundary === "identity") stop();
    }
    return result;
};
const remove = fs.rmSync;
fs.rmSync = function (path, options) {
    const value = String(path);
    if (committed && value.endsWith("/.weave/recovery") && options?.recursive) {
        const result = remove.apply(this, arguments);
        finalizing = true;
        if (boundary === "record-temp") fs.copyFileSync(recordPath, recordTemporary);
        if (boundary === "journal") stop();
        return result;
    }
    if (finalizing && value === recordTemporary && options?.force) {
        const result = remove.apply(this, arguments);
        if (boundary === "record-temp") stop();
        return result;
    }
    if (finalizing && value === recordPath && !options) {
        const result = remove.apply(this, arguments);
        if (boundary === "record-main") stop();
        return result;
    }
    if (finalizing && value.includes("/locks/") && value.endsWith(".json") && !options && boundary === "lock-release") stop();
    return remove.apply(this, arguments);
};
syncBuiltinESMExports();
`;

async function interruptedFinalization(t: TestContext, outcome: "applied" | "recovered", boundary: string): Promise<void> {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "state");
    let original: Record<string, string> | null = null;
    if (outcome === "recovered") {
        install(target, stateHome);
        original = snapshot(target);
        const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
        const previous = process.env.WEAVE_STATE_HOME;
        process.env.WEAVE_STATE_HOME = stateHome;
        try {
            beginTransaction({ target, host, operation: "update", files: [{ path: existing, action: "write", afterHash: digest("interrupted\n") }], previousLock: lock, nextLock: { ...lock } });
        } finally {
            if (previous === undefined) delete process.env.WEAVE_STATE_HOME;
            else process.env.WEAVE_STATE_HOME = previous;
        }
        writeFileSync(join(target, existing), "interrupted\n");
    }
    const hook = join(base, "finalization-hook.mjs");
    writeFileSync(hook, finalizationHook);
    const args = [cli, outcome === "applied" ? "install" : "recover", "--host", host, "--target", target, "--yes", ...(outcome === "applied" ? ["--id", "weave.design.find-usage"] : [])];
    const child = spawn("node", ["--import", hook, ...args], { env: { ...process.env, WEAVE_STATE_HOME: stateHome, WEAVE_TEST_FINALIZATION: boundary } });
    const exit = await new Promise<{ code: number | null; signal: string | null }>(resolveExit => child.once("exit", (code, signal) => resolveExit({ code, signal })));
    assert.equal(exit.signal, "SIGKILL", `${outcome}/${boundary}: process exited without reaching the requested boundary: ${exit.code}`);
    const recovered = run("recover", target, stateHome);
    assert.equal(recovered.status, 0, `${outcome}/${boundary}: ${recovered.stderr}`);
    assert.equal(existsSync(join(target, ".weave/recovery/active.json")), false);
    const transactionRoot = join(stateHome, "transactions");
    const transactionArtifacts = existsSync(transactionRoot) ? readdirSync(transactionRoot, { recursive: true, withFileTypes: true }).filter(item => item.isFile()) : [];
    assert.deepEqual(transactionArtifacts, [], `${outcome}/${boundary}: transaction evidence remained`);
    assert.equal(existsSync(join(stateHome, "locks")), true);
    assert.deepEqual(readdirSync(join(stateHome, "locks")), []);
    if (outcome === "applied") {
        const identity = JSON.parse(readFileSync(join(target, ".weave/installation.json"), "utf8"));
        assert.equal(identity.activeTransactionId, null);
        assert.ok(existsSync(join(target, ".weave/lock.json")));
        const update = run("update", target, stateHome, ["--id", "weave.design.find-usage"]);
        assert.equal(update.status, 0, update.stderr);
    } else assert.deepEqual(snapshot(target), original);
    const beforeRepeat = snapshot(base);
    const repeated = run("recover", target, stateHome);
    assert.equal(repeated.status, 0, repeated.stderr);
    assert.deepEqual(snapshot(base), beforeRepeat);
}

for (const boundary of ["record-commit", "identity", "journal", "record-temp", "record-main", "lock-release"]) {
    test(`SIGKILL at ${boundary} is recoverable for applied and recovered outcomes`, async t => {
        await interruptedFinalization(t, "applied", boundary);
        await interruptedFinalization(t, "recovered", boundary);
    });
}
