import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { beginTransaction, ensureInstallation } from "../../packages/cli/src/install.js";

const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
const digest = (value: Buffer | string): string => createHash("sha256").update(value).digest("hex");
const serialized = (value: unknown): string => JSON.stringify(value, null, 2) + "\n";

function temporary(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-transaction-hardening-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

function run(command: string, target: string, stateHome: string, approve = false, extra: string[] = []) {
    return spawnSync("node", [cli, command, "--host", "kimi-code", "--target", target, ...extra, ...(approve ? ["--yes"] : [])], {
        encoding: "utf8",
        env: { ...process.env, WEAVE_STATE_HOME: stateHome },
    });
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

function install(target: string, stateHome: string): void {
    const result = run("install", target, stateHome, true, ["--id", "weave.design.find-usage"]);
    assert.equal(result.status, 0, result.stderr);
}

function interruptedUpdate(t: TestContext): { base: string; target: string; stateHome: string; transaction: any; original: Record<string, string> } {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "state");
    install(target, stateHome);
    const original = snapshot(target);
    const existing = ".kimi-code/skills/find-usage/SKILL.md";
    const added = ".kimi-code/skills/find-usage/examples/added.md";
    const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
    const previous = process.env.WEAVE_STATE_HOME;
    process.env.WEAVE_STATE_HOME = stateHome;
    let transaction;
    try {
        transaction = beginTransaction({
            target,
            host: "kimi-code",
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

function recordPath(stateHome: string, transaction: any): string {
    return join(stateHome, "transactions", transaction.installationId, `${transaction.transactionId}.json`);
}

function expectRejected(base: string, target: string, stateHome: string, evidencePath = join(target, ".weave/recovery/active.json")): void {
    const before = snapshot(base);
    const result = run("recover", target, stateHome, true);
    assert.equal(result.status, 1, result.stdout);
    assert.deepEqual(snapshot(base), before);
    assert.ok(existsSync(evidencePath), `evidence was removed: ${evidencePath}`);
}

test("external completed status without an outcome cannot mutate a partial recovery", t => {
    const { base, target, stateHome, transaction } = interruptedUpdate(t);
    const path = recordPath(stateHome, transaction);
    const record = JSON.parse(readFileSync(path, "utf8"));
    record.status = "completed";
    writeFileSync(path, JSON.stringify(record));
    expectRejected(base, target, stateHome);
});

test("unknown status transitions fail closed and preserve partial state", t => {
    for (const status of ["pending", "finalizing", "unknown"]) {
        const { base, target, stateHome, transaction } = interruptedUpdate(t);
        const path = recordPath(stateHome, transaction);
        const record = JSON.parse(readFileSync(path, "utf8"));
        record.status = status;
        writeFileSync(path, JSON.stringify(record));
        expectRejected(base, target, stateHome);
    }
});

test("journal, installation, lock, and protected-record temporary paths are recorded and safely cleaned", t => {
    const { target, stateHome, transaction } = interruptedUpdate(t);
    for (const key of ["journalTemporaryPath", "installationTemporaryPath", "lockTemporaryPath", "recordTemporaryPath"]) assert.equal(typeof transaction[key], "string", key);
    const installation = JSON.parse(readFileSync(join(target, ".weave/installation.json"), "utf8"));
    const lock = JSON.parse(readFileSync(join(target, ".weave/recovery/lock.json"), "utf8"));
    const files = [
        [join(target, transaction.journalTemporaryPath), serialized(transaction)],
        [join(target, transaction.installationTemporaryPath), serialized(installation)],
        [join(target, transaction.lockTemporaryPath), serialized(lock)],
        [join(stateHome, transaction.recordTemporaryPath), serialized(transaction)],
    ] as const;
    for (const [path, content] of files) {
        mkdirSync(join(path, ".."), { recursive: true });
        writeFileSync(path, content, { mode: 0o600 });
    }
    const result = run("recover", target, stateHome, true);
    assert.equal(result.status, 0, result.stderr);
    for (const [path] of files) assert.equal(existsSync(path), false, path);
});

test("modified metadata and protected-record temporaries fail without deleting evidence", t => {
    for (const key of ["journalTemporaryPath", "installationTemporaryPath", "lockTemporaryPath", "recordTemporaryPath"]) {
        const { base, target, stateHome, transaction } = interruptedUpdate(t);
        assert.equal(typeof transaction[key], "string", key);
        const path = key === "recordTemporaryPath" ? join(stateHome, transaction[key]) : join(target, transaction[key]);
        mkdirSync(join(path, ".."), { recursive: true });
        writeFileSync(path, "unrecognized metadata\n");
        expectRejected(base, target, stateHome);
        assert.equal(readFileSync(path, "utf8"), "unrecognized metadata\n");
    }
});

test("protected state rejects unsafe record directories and record permissions", t => {
    for (const scenario of ["record-directory", "state-root", "record-file"]) {
        const { base, target, stateHome, transaction } = interruptedUpdate(t);
        const record = recordPath(stateHome, transaction);
        if (scenario === "record-directory") chmodSync(join(stateHome, "transactions", transaction.installationId), 0o777);
        if (scenario === "state-root") chmodSync(stateHome, 0o777);
        if (scenario === "record-file") chmodSync(record, 0o644);
        expectRejected(base, target, stateHome);
    }
});

test("protected record rejects unknown fields and malformed operations", t => {
    for (const scenario of ["unknown-field", "operation", "identity", "path"]) {
        const { base, target, stateHome, transaction } = interruptedUpdate(t);
        const path = recordPath(stateHome, transaction);
        const record = JSON.parse(readFileSync(path, "utf8"));
        if (scenario === "unknown-field") record.unexpected = true;
        if (scenario === "operation") record.operation = "replace-everything";
        if (scenario === "identity") record.installationId = "not-a-uuid";
        if (scenario === "path") record.files[0].path = "../outside";
        writeFileSync(path, JSON.stringify(record));
        expectRejected(base, target, stateHome);
    }
});

test("operations hold and release the per-installation lock", async t => {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "state");
    const lock = join(stateHome, "locks", `${digest(join(realpathSync(base), "target"))}.json`);
    const child = spawn("node", [cli, "install", "--host", "kimi-code", "--target", target, "--yes"], { env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
    const exited = new Promise(resolve => child.once("exit", resolve));
    let observed = false;
    const deadline = Date.now() + 15000;
    while (child.exitCode === null && Date.now() < deadline) {
        if (existsSync(lock)) observed = true;
        await new Promise(resolve => setTimeout(resolve, 1));
    }
    const exit = await exited;
    assert.equal(exit, 0);
    assert.equal(observed, true, "the running process never created its installation lock");
    assert.equal(existsSync(lock), false, "completed operation releases its lock");
});

test("an invalid pre-existing lock fails closed without changing the target", t => {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "state");
    const lock = join(stateHome, "locks", `${digest(resolve(target))}.json`);
    mkdirSync(join(lock, ".."), { recursive: true });
    writeFileSync(lock, "unknown lock content\n");
    const result = run("install", target, stateHome, true, ["--id", "weave.design.find-usage"]);
    assert.equal(result.status, 1);
    assert.equal(existsSync(join(target, ".kimi-code")), false);
    assert.equal(readFileSync(lock, "utf8"), "unknown lock content\n");
});


test("live locks reject competing operations and dead-process locks are recoverable", async t => {
    for (const scenario of ["live", "stale"]) {
        const base = temporary(t);
        const target = join(base, "target");
        const stateHome = join(base, "state");
        const lockPath = join(stateHome, "locks", `${digest(join(realpathSync(base), "target"))}.json`);
        mkdirSync(join(lockPath, ".."), { recursive: true });
        chmodSync(stateHome, 0o700);
        chmodSync(join(stateHome, "locks"), 0o700);
        let pid = process.pid;
        if (scenario === "stale") {
            const child = spawn(process.execPath, ["-e", "process.exit(0)"]);
            pid = child.pid!;
            await new Promise(resolve => child.once("exit", resolve));
        }
        writeFileSync(lockPath, serialized({ schemaVersion: "weave.transaction-lock/v1", lockId: randomUUID(), target: join(realpathSync(base), "target"), pid, createdAt: new Date().toISOString() }));
        chmodSync(lockPath, 0o600);
        const result = run("install", target, stateHome, true, ["--id", "weave.design.find-usage"]);
        if (scenario === "live") {
            assert.equal(result.status, 1);
            assert.match(result.stderr, /locked by running process/);
            assert.ok(existsSync(lockPath));
            rmSync(lockPath);
        } else {
            assert.equal(result.status, 0, result.stderr);
            assert.equal(existsSync(lockPath), false);
        }
    }
});

test("independent process operations preserve installation state under the lock", async t => {
    for (const scenario of ["install-install", "install-update", "update-update", "uninstall-recover", "recover-recover"]) {
        const base = temporary(t);
        let target = join(base, "target");
        let stateHome = join(base, "state");
        let original: Record<string, string> = {};
        if (["update-update", "uninstall-recover", "recover-recover"].includes(scenario)) {
            install(target, stateHome);
            original = snapshot(target);
        }
        if (["uninstall-recover", "recover-recover"].includes(scenario)) {
            const existing = ".kimi-code/skills/find-usage/SKILL.md";
            const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
            const previous = process.env.WEAVE_STATE_HOME;
            process.env.WEAVE_STATE_HOME = stateHome;
            try {
                beginTransaction({ target, host: "kimi-code", operation: "update", files: [{ path: existing, action: "write", afterHash: digest("interrupted\n") }], previousLock: lock, nextLock: { ...lock } });
            } finally {
                if (previous === undefined) delete process.env.WEAVE_STATE_HOME;
                else process.env.WEAVE_STATE_HOME = previous;
            }
            writeFileSync(join(target, existing), "interrupted\n");
        }
        const commands = scenario === "install-install" ? ["install", "install"] : scenario === "install-update" ? ["install", "update"] : scenario === "update-update" ? ["update", "update"] : scenario === "uninstall-recover" ? ["uninstall", "recover"] : ["recover", "recover"];
        const children = commands.map(command => spawn("node", [cli, command, "--host", "kimi-code", "--target", target, ...(command === "update" ? ["--id", "weave.design.find-usage"] : []), "--yes"], { env: { ...process.env, WEAVE_STATE_HOME: stateHome } }));
        const outcomes = await Promise.all(children.map(child => new Promise<{ exit: number | null; error: string }>(resolve => {
            let error = "";
            child.stderr.on("data", data => error += data);
            child.once("exit", exit => resolve({ exit, error }));
        })));
        const lockPath = join(stateHome, "locks", `${digest(join(realpathSync(base), "target"))}.json`);
        assert.equal(existsSync(lockPath), false, scenario);
        if (existsSync(join(target, ".weave/recovery/active.json"))) {
            const retry = spawnSync("node", [cli, "recover", "--host", "kimi-code", "--target", target, "--yes"], { encoding: "utf8", env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
            assert.equal(retry.status, 0, `${scenario}: bounded recovery retry failed: ${retry.stderr}; concurrent outcomes: ${JSON.stringify(outcomes)}`);
        }
        assert.equal(existsSync(join(target, ".weave/recovery/active.json")), false, scenario);
        const transactionRoot = join(stateHome, "transactions");
        const records = existsSync(transactionRoot) ? readdirSync(transactionRoot, { recursive: true, withFileTypes: true }).filter(item => item.isFile()) : [];
        assert.equal(records.length, 0, `${scenario}: transaction evidence remained after successful finalization`);
        if (scenario === "update-update" || scenario === "recover-recover") assert.deepEqual(snapshot(target), original, scenario);
        assert.ok(outcomes.every(item => item.exit === 0 || item.exit === 1), scenario);
        assert.ok(outcomes.every(item => item.exit !== null), scenario);
    }
});


test("macOS aliases cannot acquire two locks for one physical installation", { skip: process.platform !== "darwin" ? "macOS /private aliases are required" : false }, async t => {
    const base = temporary(t);
    const target = join(base, "target");
    const alternate = join("/private", target);
    const stateHome = join(base, "state");
    const first = spawn("node", [cli, "install", "--host", "kimi-code", "--target", target, "--yes"], { env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
    const firstExited = new Promise(resolve => first.once("exit", resolve));
    let firstError = "";
    first.stderr.on("data", data => firstError += data);
    let stopped = false;
    try {
        const deadline = Date.now() + 15000;
        const canonicalTarget = join(realpathSync(base), "target");
        let completeLock: any = null;
        let lastObservation = "lock not observed";
        while (!completeLock && first.exitCode === null && Date.now() < deadline) {
            const lockDirectory = join(stateHome, "locks");
            if (existsSync(lockDirectory)) {
                for (const name of readdirSync(lockDirectory).filter(name => name.endsWith(".json"))) {
                    const path = join(lockDirectory, name);
                    const content = readFileSync(path, "utf8");
                    try {
                        const value = JSON.parse(content);
                        if (value.schemaVersion === "weave.transaction-lock/v1" && value.target === canonicalTarget && value.pid === first.pid && typeof value.lockId === "string" && value.lockId && typeof value.createdAt === "string" && value.createdAt) completeLock = value;
                        else lastObservation = `unexpected lock content: ${content}`;
                    } catch {
                        lastObservation = `partial or invalid lock JSON: ${JSON.stringify(content)}`;
                    }
                }
            }
            if (!completeLock) await new Promise(resolve => setTimeout(resolve, 1));
        }
        assert.ok(completeLock, `complete canonical lock was not observed before timeout; first exit=${first.exitCode}; ${lastObservation}; stderr=${firstError}`);
        process.kill(first.pid!, "SIGSTOP");
        stopped = true;
        const before = readdirSync(join(stateHome, "locks"));
        assert.equal(before.length, 1);
        const second = spawn("node", [cli, "install", "--host", "kimi-code", "--target", alternate, "--yes"], { env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
        const secondExited = new Promise(resolve => second.once("exit", resolve));
        let sawTwoLocks = false;
        const secondDeadline = Date.now() + 15000;
        while (second.exitCode === null && Date.now() < secondDeadline) {
            const current = readdirSync(join(stateHome, "locks"));
            if (current.length > 1) {
                sawTwoLocks = true;
                break;
            }
            await new Promise(resolve => setTimeout(resolve, 1));
        }
        if (second.exitCode === null) process.kill(second.pid!, "SIGSTOP");
        const after = readdirSync(join(stateHome, "locks"));
        if (second.exitCode === null) process.kill(second.pid!, "SIGCONT");
        const secondExit = await secondExited;
        assert.equal(secondExit, 1);
        assert.equal(sawTwoLocks, false, "alternate alias created an independent lock while the first process was alive");
        const identities = after.map(name => JSON.parse(readFileSync(join(stateHome, "locks", name), "utf8")).target);
        assert.equal(new Set(identities.map(path => resolve(path))).size, 1);
    } finally {
        if (stopped) process.kill(first.pid!, "SIGCONT");
    }
    const exit = await firstExited;
    assert.ok(exit === 0 || exit === 1);
});

test("journal-less completed recovery finalizes after journal removal and is idempotent", t => {
    const { base, target, stateHome, transaction, original } = interruptedUpdate(t);
    for (const file of transaction.files) {
        const destination = join(target, file.path);
        if (file.existed) cpSync(join(target, ".weave/recovery/files", file.path), destination);
        else rmSync(destination, { force: true });
    }
    cpSync(join(target, ".weave/recovery/lock.json"), join(target, ".weave/lock.json"));
    const record = recordPath(stateHome, transaction);
    const value = JSON.parse(readFileSync(record, "utf8"));
    value.status = "completed";
    value.outcome = "recovered";
    writeFileSync(record, JSON.stringify(value));
    rmSync(join(target, ".weave/recovery"), { recursive: true, force: true });
    const result = run("recover", target, stateHome, true);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).finalized, true);
    assert.deepEqual(snapshot(target), original);
    const installation = JSON.parse(readFileSync(join(target, ".weave/installation.json"), "utf8"));
    assert.equal(installation.activeTransactionId, null);
    assert.equal(existsSync(record), false);
    const repeated = run("recover", target, stateHome, true);
    assert.equal(repeated.status, 0, repeated.stderr);
    assert.deepEqual(snapshot(target), original);
});

test("journal-less finalization can clean a completed record after identity cleanup", t => {
    const { target, stateHome, transaction, original } = interruptedUpdate(t);
    for (const file of transaction.files) {
        if (file.existed) cpSync(join(target, ".weave/recovery/files", file.path), join(target, file.path));
        else rmSync(join(target, file.path), { force: true });
    }
    cpSync(join(target, ".weave/recovery/lock.json"), join(target, ".weave/lock.json"));
    const record = recordPath(stateHome, transaction);
    const value = JSON.parse(readFileSync(record, "utf8"));
    value.status = "completed";
    value.outcome = "recovered";
    writeFileSync(record, JSON.stringify(value));
    rmSync(join(target, ".weave/recovery"), { recursive: true, force: true });
    const installationPath = join(target, ".weave/installation.json");
    const installation = JSON.parse(readFileSync(installationPath, "utf8"));
    writeFileSync(installationPath, JSON.stringify({ ...installation, activeTransactionId: null }));
    const result = run("recover", target, stateHome, true);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(record), false);
    assert.deepEqual(snapshot(target), original);
});

test("journal-less applying or ambiguous records fail closed", t => {
    for (const status of ["applying", "unknown"]) {
        const { base, target, stateHome, transaction } = interruptedUpdate(t);
        const record = recordPath(stateHome, transaction);
        const value = JSON.parse(readFileSync(record, "utf8"));
        value.status = status;
        writeFileSync(record, JSON.stringify(value));
        rmSync(join(target, ".weave/recovery/active.json"));
        expectRejected(base, target, stateHome, record);
    }
});

test("recovery through an alternate macOS alias resolves the same transaction and lock", { skip: process.platform !== "darwin" ? "macOS /private aliases are required" : false }, t => {
    const { target, stateHome, original } = interruptedUpdate(t);
    const alternate = join("/private", target);
    const result = run("recover", alternate, stateHome, true);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(snapshot(target), original);
    assert.equal(existsSync(join(stateHome, "locks", `${digest(realpathSync(target))}.json`)), false);
});


test("canonical identity handles nested missing targets and rejects unsafe parent aliases", t => {
    const base = temporary(t);
    const target = join(base, "missing/nested/target");
    const stateHome = join(base, "state");
    const result = run("install", target, stateHome, true, ["--id", "weave.design.find-usage"]);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(join(target, ".kimi-code/skills/find-usage/SKILL.md")));

    const external = join(base, "external");
    mkdirSync(external);
    const alias = join(base, "alias");
    symlinkSync(external, alias, "dir");
    const rejected = run("install", join(alias, "nested/target"), stateHome, true, ["--id", "weave.design.find-usage"]);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /symlink/i);
    assert.deepEqual(readdirSync(external), []);
});

test("two processes cannot both take over one stale lock", async t => {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "state");
    const canonicalTarget = join(realpathSync(base), "target");
    const lockPath = join(stateHome, "locks", `${digest(canonicalTarget)}.json`);
    mkdirSync(join(lockPath, ".."), { recursive: true });
    chmodSync(stateHome, 0o700);
    chmodSync(join(stateHome, "locks"), 0o700);
    const exited = spawn(process.execPath, ["-e", "process.exit(0)"]);
    await new Promise(resolve => exited.once("exit", resolve));
    writeFileSync(lockPath, serialized({ schemaVersion: "weave.transaction-lock/v1", lockId: randomUUID(), target: canonicalTarget, pid: exited.pid, createdAt: new Date().toISOString() }));
    chmodSync(lockPath, 0o600);
    const children = [0, 1].map(() => spawn("node", [cli, "install", "--host", "kimi-code", "--target", target, "--yes"], { env: { ...process.env, WEAVE_STATE_HOME: stateHome } }));
    const outcomes = await Promise.all(children.map(child => new Promise(resolve => {
        let error = "";
        child.stderr.on("data", data => error += data);
        child.once("exit", exit => resolve({ exit, error }));
    })));
    assert.ok(outcomes.every((item: any) => item.exit === 0 || item.exit === 1), JSON.stringify(outcomes));
    assert.equal(existsSync(lockPath), false);
    assert.equal(existsSync(join(target, ".weave/recovery/active.json")), false);
    assert.equal(readFileSync(join(target, ".kimi-code/skills/find-usage/SKILL.md"), "utf8"), readFileSync(join(root, "core/skills/design/find-usage/SKILL.md"), "utf8"));
});

test("SIGKILL during finalization and lock release is recoverable", async t => {
    for (let attempt = 0; attempt < 8; attempt++) {
        const base = temporary(t);
        const target = join(base, "target");
        const stateHome = join(base, "state");
        const child = spawn("node", [cli, "install", "--host", "kimi-code", "--target", target, "--yes"], { env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
        const exited = new Promise(resolve => child.once("exit", resolve));
        let killed = false;
        const deadline = Date.now() + 15000;
        while (child.exitCode === null && Date.now() < deadline) {
            const transactionRoot = join(stateHome, "transactions");
            if (existsSync(transactionRoot)) {
                const records = readdirSync(transactionRoot, { recursive: true, withFileTypes: true }).filter(item => item.isFile() && item.name.endsWith(".json"));
                const lockPath = join(stateHome, "locks", `${digest(join(realpathSync(base), "target"))}.json`);
                if (records.some(item => {
                    try { return JSON.parse(readFileSync(join(item.parentPath, item.name), "utf8")).status === "completed"; } catch { return false; }
                }) && !existsSync(join(target, ".weave/recovery/active.json")) && existsSync(lockPath)) {
                    process.kill(child.pid!, "SIGKILL");
                    killed = true;
                    break;
                }
            }
            await new Promise(resolve => setTimeout(resolve, 1));
        }
        if (!killed) {
            await exited;
            continue;
        }
        await exited;
        let recovered = run("recover", target, stateHome, true);
        if (recovered.status === 1 && /temporary (?:file )?content is not recognized/i.test(recovered.stderr)) {
            const match = recovered.stderr.match(/temporary (?:file )?content is not recognized: ([^;]+\.tmp)/i);
            assert.ok(match, recovered.stderr);
            const temporaryPath = match![1].trim();
            const transactionRoot = join(stateHome, "transactions");
            const records = readdirSync(transactionRoot, { recursive: true, withFileTypes: true }).filter(item => item.isFile() && item.name.endsWith(".json"));
            assert.equal(records.length, 1);
            const transaction = JSON.parse(readFileSync(join(records[0].parentPath, records[0].name), "utf8"));
            const allowed = [transaction.journalTemporaryPath, transaction.installationTemporaryPath, transaction.lockTemporaryPath, transaction.recordTemporaryPath, ...transaction.files.map((file: any) => file.temporaryPath)];
            assert.ok(allowed.includes(temporaryPath), `unrecorded temporary cleanup rejected: ${temporaryPath}`);
            const absoluteTemporary = join(temporaryPath === transaction.recordTemporaryPath ? stateHome : target, temporaryPath);
            assert.ok(existsSync(absoluteTemporary), "unrecognized content was not preserved");
            rmSync(absoluteTemporary);
            recovered = run("recover", target, stateHome, true);
        }
        assert.equal(recovered.status, 0, recovered.stderr);
        assert.equal(existsSync(join(target, ".weave/recovery/active.json")), false);
        assert.equal(existsSync(join(stateHome, "locks", `${digest(join(realpathSync(base), "target"))}.json`)), false);
        const transactionRoot = join(stateHome, "transactions");
        assert.equal(existsSync(transactionRoot) ? readdirSync(transactionRoot, { recursive: true, withFileTypes: true }).filter(item => item.isFile()).length : 0, 0);
        assert.equal(readFileSync(join(target, ".kimi-code/skills/find-usage/SKILL.md"), "utf8"), readFileSync(join(root, "core/skills/design/find-usage/SKILL.md"), "utf8"));
        return;
    }
    assert.fail("could not interrupt the finalization/lock-release boundary");
});


test("journal-less completed first install can finish after identity removal", t => {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "state");
    const transactionId = randomUUID();
    const installation = ensureInstallation(target, "kimi-code", transactionId);
    const path = ".kimi-code/skills/find-usage/SKILL.md";
    const nextLock = { schemaVersion: "weave.install-lock/v1" as const, host: "kimi-code" as const, installationId: installation.value.installationId, capabilities: { "weave.design.find-usage": "1.0.0" }, ownedFiles: { [path]: digest("partial install\n") } };
    const previous = process.env.WEAVE_STATE_HOME;
    process.env.WEAVE_STATE_HOME = stateHome;
    let transaction;
    try {
        transaction = beginTransaction({ target, host: "kimi-code", operation: "install", files: [{ path, action: "write", afterHash: digest("partial install\n") }], previousLock: null, nextLock, transactionId, installationExisted: false });
    } finally {
        if (previous === undefined) delete process.env.WEAVE_STATE_HOME;
        else process.env.WEAVE_STATE_HOME = previous;
    }
    const record = recordPath(stateHome, transaction);
    const value = JSON.parse(readFileSync(record, "utf8"));
    value.status = "completed";
    value.outcome = "recovered";
    writeFileSync(record, JSON.stringify(value));
    rmSync(join(target, ".weave/recovery"), { recursive: true, force: true });
    rmSync(join(target, ".weave/installation.json"));
    const result = run("recover", target, stateHome, true);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(record), false);
    assert.equal(existsSync(join(target, path)), false);
});

test("multiple completed journal-less records for one target are ambiguous and preserved", t => {
    const { base, target, stateHome, transaction } = interruptedUpdate(t);
    const record = recordPath(stateHome, transaction);
    const value = JSON.parse(readFileSync(record, "utf8"));
    value.status = "completed";
    value.outcome = "recovered";
    writeFileSync(record, JSON.stringify(value));
    rmSync(join(target, ".weave/recovery/active.json"));
    const secondId = randomUUID();
    const second = { ...value, transactionId: secondId, journalTemporaryPath: `.weave/recovery/active.json.weave-${secondId}.tmp`, installationTemporaryPath: `.weave/installation.json.weave-${secondId}.tmp`, lockTemporaryPath: `.weave/lock.json.weave-${secondId}.tmp`, recordTemporaryPath: `transactions/${transaction.installationId}/${secondId}.tmp` };
    const secondPath = join(stateHome, "transactions", transaction.installationId, `${secondId}.json`);
    writeFileSync(secondPath, JSON.stringify(second));
    expectRejected(base, target, stateHome, record);
    assert.ok(existsSync(secondPath));
});
