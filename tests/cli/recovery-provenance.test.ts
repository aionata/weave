import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { beginTransaction } from "../../packages/cli/src/install.js";

const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
const digest = (value: Buffer | string): string => createHash("sha256").update(value).digest("hex");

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

function run(target: string, stateHome: string, approve = false) {
    return spawnSync("node", [cli, "recover", "--host", "kimi-code", "--target", target, ...(approve ? ["--yes"] : [])], {
        encoding: "utf8",
        env: { ...process.env, WEAVE_STATE_HOME: stateHome },
    });
}

function interrupted(t: TestContext): { base: string; target: string; stateHome: string; transaction: any } {
    const base = temporary(t);
    const target = join(base, "target");
    const stateHome = join(base, "protected-state");
    const installed = spawnSync("node", [cli, "install", "--host", "kimi-code", "--target", target, "--id", "weave.design.find-usage", "--yes"], { encoding: "utf8", env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
    assert.equal(installed.status, 0, installed.stderr);
    const skillPath = ".kimi-code/skills/find-usage/SKILL.md";
    const addedPath = ".kimi-code/skills/find-usage/examples/added.md";
    const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
    const before = process.env.WEAVE_STATE_HOME;
    process.env.WEAVE_STATE_HOME = stateHome;
    let transaction;
    try {
        transaction = beginTransaction({
            target,
            host: "kimi-code",
            operation: "update",
            files: [
                { path: skillPath, action: "write", afterHash: digest("updated skill\n") },
                { path: addedPath, action: "write", afterHash: digest("added content\n") },
            ],
            previousLock: lock,
            nextLock: { ...lock },
        });
    } finally {
        if (before === undefined) delete process.env.WEAVE_STATE_HOME;
        else process.env.WEAVE_STATE_HOME = before;
    }
    writeFileSync(join(target, skillPath), "updated skill\n");
    writeFileSync(join(target, addedPath), "added content\n");
    return { base, target, stateHome, transaction };
}

function temporary(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-recovery-provenance-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

function journal(target: string): any {
    return JSON.parse(readFileSync(join(target, ".weave/recovery/active.json"), "utf8"));
}

function writeJournal(target: string, value: unknown): void {
    writeFileSync(join(target, ".weave/recovery/active.json"), JSON.stringify(value));
}

function expectRejectedWithoutChanges(base: string, target: string, stateHome: string): void {
    const before = snapshot(base);
    const result = run(target, stateHome, true);
    assert.equal(result.status, 1, result.stdout);
    assert.deepEqual(snapshot(base), before);
    assert.ok(existsSync(join(target, ".weave/recovery/active.json")));
}

test("post-interruption journal additions cannot delete or overwrite unrecorded user files", t => {
    const { base, target, stateHome } = interrupted(t);
    const addedPath = ".kimi-code/skills/find-usage/examples/unrecorded-new.md";
    const existingPath = ".kimi-code/skills/find-usage/examples/unrecorded-existing.md";
    writeFileSync(join(target, addedPath), "new user content\n");
    writeFileSync(join(target, existingPath), "existing user content\n");
    const value = journal(target);
    value.files.push(
        { path: addedPath, action: "write", afterHash: digest("new user content\n"), existed: false, beforeHash: null, backupHash: null },
        { path: existingPath, action: "write", afterHash: digest("other content\n"), existed: true, beforeHash: digest("existing user content\n"), backupHash: digest("attacker content\n") },
    );
    writeJournal(target, value);
    const backup = join(target, ".weave/recovery/files", existingPath);
    mkdirSync(dirname(backup), { recursive: true });
    writeFileSync(backup, "attacker content\n");
    expectRejectedWithoutChanges(base, target, stateHome);
    assert.equal(readFileSync(join(target, addedPath), "utf8"), "new user content\n");
    assert.equal(readFileSync(join(target, existingPath), "utf8"), "existing user content\n");
});

test("operation, identity, duplicate, missing-entry, backup, and destination tampering fail closed", t => {
    for (const scenario of ["operation", "host", "installation", "duplicate", "missing-entry", "backup", "destination"]) {
        const { base, target, stateHome } = interrupted(t);
        const value = journal(target);
        if (scenario === "operation") value.operation = "uninstall";
        if (scenario === "host") value.host = "codex";
        if (scenario === "installation") value.installationId = randomUUID();
        if (scenario === "duplicate") value.files.push(value.files[0]);
        if (scenario === "missing-entry") value.files.pop();
        if (scenario === "backup") writeFileSync(join(target, ".weave/recovery/files", value.files[0].path), "attacker backup\n");
        if (scenario === "destination") writeFileSync(join(target, value.files[0].path), "user edit after interruption\n");
        writeJournal(target, value);
        expectRejectedWithoutChanges(base, target, stateHome);
    }
});

test("a replayed journal is rejected after legitimate recovery", t => {
    const { base, target, stateHome } = interrupted(t);
    const saved = join(base, "saved-recovery");
    cpSync(join(target, ".weave/recovery"), saved, { recursive: true });
    const installationPath = join(target, ".weave/installation.json");
    const activeInstallation = readFileSync(installationPath, "utf8");
    const legitimate = run(target, stateHome, true);
    assert.equal(legitimate.status, 0, legitimate.stderr);
    rmSync(join(target, ".weave/recovery"), { recursive: true, force: true });
    cpSync(saved, join(target, ".weave/recovery"), { recursive: true });
    writeFileSync(installationPath, activeInstallation);
    expectRejectedWithoutChanges(base, target, stateHome);
});

test("only exact recorded temporary files with expected content are removed", t => {
    const { base, target, stateHome, transaction } = interrupted(t);
    const temporaryPath = transaction.files[0].temporaryPath;
    assert.equal(typeof temporaryPath, "string");
    assert.equal(temporaryPath.includes(".."), false);
    const recorded = join(target, temporaryPath);
    writeFileSync(recorded, "updated skill\n");
    const unrecorded = join(target, `${transaction.files[1].path}.weave-${randomUUID()}.tmp`);
    writeFileSync(unrecorded, "unrecognized user file\n");
    const result = run(target, stateHome, true);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(recorded), false);
    assert.equal(existsSync(unrecorded), true);
    assert.equal(readFileSync(unrecorded, "utf8"), "unrecognized user file\n");
    assert.equal(existsSync(join(target, ".weave/recovery/active.json")), false);
});

test("modified, outside, and symlinked temporary paths fail without deleting content", t => {
    for (const scenario of ["modified", "outside", "symlink"]) {
        const { base, target, stateHome, transaction } = interrupted(t);
        const temporaryPath = transaction.files[0].temporaryPath;
        assert.equal(typeof temporaryPath, "string");
        const recorded = join(target, temporaryPath);
        if (scenario === "outside") {
            const value = journal(target);
            value.files[0].temporaryPath = "../outside.tmp";
            writeJournal(target, value);
        } else if (scenario === "symlink") {
            const outside = join(base, "outside.txt");
            writeFileSync(outside, "outside user content\n");
            symlinkSync(outside, recorded);
        } else writeFileSync(recorded, "modified temporary content\n");
        expectRejectedWithoutChanges(base, target, stateHome);
        if (scenario === "outside") assert.equal(existsSync(join(base, "outside.tmp")), false);
        if (scenario === "symlink") assert.equal(readFileSync(join(base, "outside.txt"), "utf8"), "outside user content\n");
        if (scenario === "modified") assert.equal(readFileSync(recorded, "utf8"), "modified temporary content\n");
    }
});


test("update removals and uninstall recovery use exact recorded restoration temporaries", t => {
    for (const operation of ["update", "uninstall"]) {
        const base = temporary(t);
        const target = join(base, "target");
        const stateHome = join(base, "protected-state");
        const installed = spawnSync("node", [cli, "install", "--host", "kimi-code", "--target", target, "--id", "weave.design.find-usage", "--yes"], { encoding: "utf8", env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
        assert.equal(installed.status, 0, installed.stderr);
        const path = ".kimi-code/skills/find-usage/SKILL.md";
        const original = readFileSync(join(target, path));
        const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
        const nextLock = operation === "uninstall" ? null : { ...lock, ownedFiles: Object.fromEntries(Object.entries(lock.ownedFiles).filter(([name]) => name !== path)) };
        const previous = process.env.WEAVE_STATE_HOME;
        process.env.WEAVE_STATE_HOME = stateHome;
        let transaction;
        try {
            transaction = beginTransaction({ target, host: "kimi-code", operation: operation as "update" | "uninstall", files: [{ path, action: "remove", afterHash: null }], previousLock: lock, nextLock });
        } finally {
            if (previous === undefined) delete process.env.WEAVE_STATE_HOME;
            else process.env.WEAVE_STATE_HOME = previous;
        }
        const temporaryPath = transaction.files[0].temporaryPath;
        assert.equal(typeof temporaryPath, "string");
        rmSync(join(target, path));
        const result = run(target, stateHome, true);
        assert.equal(result.status, 0, result.stderr);
        assert.deepEqual(readFileSync(join(target, path)), original);
        assert.equal(existsSync(join(target, temporaryPath as string)), false);
    }
});
