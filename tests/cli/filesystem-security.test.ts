import assert from "node:assert/strict";
import { after, test, type TestContext } from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const testStateHome = mkdtempSync(join(tmpdir(), "weave-filesystem-state-"));
process.env.WEAVE_STATE_HOME = testStateHome;
after(() => rmSync(testStateHome, { recursive: true, force: true }));
const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
const digest = (value: Buffer | string): string => createHash("sha256").update(value).digest("hex");

function temporary(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-filesystem-security-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

function run(args: string[]) {
    return spawnSync("node", [cli, ...args], { encoding: "utf8", cwd: root });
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

function install(target: string): void {
    const result = run(["install", "--host", "kimi-code", "--target", target, "--id", "weave.design.find-usage", "--yes"]);
    assert.equal(result.status, 0, result.stderr);
}

function forgedJournal(target: string, path = "victim.txt", existed = false): void {
    const recovery = join(target, ".weave/recovery");
    mkdirSync(recovery, { recursive: true });
    writeFileSync(join(recovery, "active.json"), JSON.stringify({
        schemaVersion: "weave.install-transaction/v1",
        host: "kimi-code",
        status: "applying",
        files: [{ path, existed }],
        lockExisted: false,
    }));
}

test("doctor, install dry run, and uninstall dry run leave filesystem hashes unchanged", t => {
    for (const command of ["doctor", "install", "uninstall"]) {
        const target = join(temporary(t), command);
        mkdirSync(target, { recursive: true });
        writeFileSync(join(target, "victim.txt"), "user data\n");
        forgedJournal(target);
        const before = snapshot(target);
        const result = run([command, "--host", "kimi-code", "--target", target]);
        assert.equal(result.status, 0, `${command}: ${result.stderr}`);
        assert.equal(JSON.parse(result.stdout).recoveryRequired, true, command);
        assert.deepEqual(snapshot(target), before, command);
    }
});

test("explicit recovery rejects forged deletion and overwrite journals without mutations", t => {
    for (const existed of [false, true]) {
        const target = temporary(t);
        writeFileSync(join(target, "victim.txt"), "user data\n");
        forgedJournal(target, "victim.txt", existed);
        if (existed) {
            mkdirSync(join(target, ".weave/recovery/files"), { recursive: true });
            writeFileSync(join(target, ".weave/recovery/files/victim.txt"), "attacker content\n");
        }
        const before = snapshot(target);
        const result = run(["recover", "--host", "kimi-code", "--target", target, "--yes"]);
        assert.equal(result.status, 1);
        assert.match(result.stderr, /journal|installation|transaction|schema/i);
        assert.deepEqual(snapshot(target), before);
        assert.equal(readFileSync(join(target, "victim.txt"), "utf8"), "user data\n");
    }
});

test("recovery rejects absolute, traversal, and duplicate paths before mutation", t => {
    for (const path of ["/absolute/user-file", "../outside.txt", ".kimi-code/skills/one/SKILL.md"]) {
        const target = temporary(t);
        writeFileSync(join(target, "victim.txt"), "preserved\n");
        forgedJournal(target, path, false);
        if (path.endsWith("one/SKILL.md")) {
            const journalPath = join(target, ".weave/recovery/active.json");
            const journal = JSON.parse(readFileSync(journalPath, "utf8"));
            journal.files.push({ path, existed: false });
            writeFileSync(journalPath, JSON.stringify(journal));
        }
        const before = snapshot(target);
        const result = run(["recover", "--host", "kimi-code", "--target", target, "--yes"]);
        assert.equal(result.status, 1, path);
        assert.deepEqual(snapshot(target), before, path);
        assert.ok(existsSync(join(target, ".weave/recovery/active.json")), path);
    }
});

test("legitimate WEAVE transaction previews, recovers, and preserves its original lock", async t => {
    const target = temporary(t);
    install(target);
    const installModule = await import(join(root, "packages/validator/dist/packages/cli/src/install.js"));
    assert.equal(typeof (installModule as any).beginTransaction, "function", "production transaction creator is unavailable");

    const skillPath = ".kimi-code/skills/find-usage/SKILL.md";
    const addedPath = ".kimi-code/skills/design-patterns/SKILL.md";
    const skill = join(target, skillPath);
    const original = readFileSync(skill);
    const originalLock = readFileSync(join(target, ".weave/lock.json"));
    const lock = JSON.parse(originalLock.toString());
    const installation = JSON.parse(readFileSync(join(target, ".weave/installation.json"), "utf8"));
    const nextLock = { ...lock, installationId: installation.installationId };
    const newContent = "interrupted update\n";
    const addedContent = "interrupted addition\n";
    (installModule as any).beginTransaction({
        target,
        host: "kimi-code",
        operation: "update",
        files: [
            { path: skillPath, action: "write", afterHash: digest(newContent) },
            { path: addedPath, action: "write", afterHash: digest(addedContent) },
        ],
        previousLock: lock,
        nextLock,
    });
    writeFileSync(skill, newContent);
    mkdirSync(join(target, addedPath, ".."), { recursive: true });
    writeFileSync(join(target, addedPath), addedContent);

    const beforePreview = snapshot(target);
    const preview = run(["recover", "--host", "kimi-code", "--target", target]);
    assert.equal(preview.status, 0, preview.stderr);
    const plan = JSON.parse(preview.stdout);
    assert.equal(plan.dryRun, true);
    assert.equal(plan.files.length, 2);
    assert.deepEqual(snapshot(target), beforePreview);

    const recovered = run(["recover", "--host", "kimi-code", "--target", target, "--yes"]);
    assert.equal(recovered.status, 0, recovered.stderr);
    assert.deepEqual(readFileSync(skill), original);
    assert.equal(existsSync(join(target, addedPath)), false);
    assert.deepEqual(readFileSync(join(target, ".weave/lock.json")), originalLock);
    assert.equal(existsSync(join(target, ".weave/recovery/active.json")), false);
});

test("legitimate recovery rejects invalid backups and another installation without mutations", async t => {
    for (const scenario of ["invalid-backup", "other-installation"]) {
        const target = temporary(t);
        install(target);
        const installModule = await import(join(root, "packages/validator/dist/packages/cli/src/install.js"));
        assert.equal(typeof (installModule as any).beginTransaction, "function");
        const skillPath = ".kimi-code/skills/find-usage/SKILL.md";
        const skill = join(target, skillPath);
        const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
        const installationPath = join(target, ".weave/installation.json");
        const installation = JSON.parse(readFileSync(installationPath, "utf8"));
        const nextLock = { ...lock, installationId: installation.installationId };
        const newContent = `interrupted ${scenario}\n`;
        (installModule as any).beginTransaction({
            target,
            host: "kimi-code",
            operation: "update",
            files: [{ path: skillPath, action: "write", afterHash: digest(newContent) }],
            previousLock: lock,
            nextLock,
        });
        writeFileSync(skill, newContent);
        if (scenario === "invalid-backup") writeFileSync(join(target, ".weave/recovery/files", skillPath), "tampered backup\n");
        else writeFileSync(installationPath, JSON.stringify({ ...installation, installationId: randomUUID() }));
        const before = snapshot(target);
        const result = run(["recover", "--host", "kimi-code", "--target", target, "--yes"]);
        assert.equal(result.status, 1, scenario);
        assert.deepEqual(snapshot(target), before, scenario);
        assert.ok(existsSync(join(target, ".weave/recovery/active.json")), scenario);
    }
});

test("a partially completed legitimate recovery can be retried safely", async t => {
    const target = temporary(t);
    install(target);
    const installModule = await import(join(root, "packages/validator/dist/packages/cli/src/install.js"));
    assert.equal(typeof (installModule as any).beginTransaction, "function");
    const skillPath = ".kimi-code/skills/find-usage/SKILL.md";
    const addedPath = ".kimi-code/skills/design-patterns/SKILL.md";
    const skill = join(target, skillPath);
    const original = readFileSync(skill);
    const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
    const installation = JSON.parse(readFileSync(join(target, ".weave/installation.json"), "utf8"));
    const nextLock = { ...lock, installationId: installation.installationId };
    const newContent = "new version\n";
    const addedContent = "new file\n";
    (installModule as any).beginTransaction({
        target,
        host: "kimi-code",
        operation: "update",
        files: [
            { path: skillPath, action: "write", afterHash: digest(newContent) },
            { path: addedPath, action: "write", afterHash: digest(addedContent) },
        ],
        previousLock: lock,
        nextLock,
    });
    writeFileSync(skill, original);
    const result = run(["recover", "--host", "kimi-code", "--target", target, "--yes"]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readFileSync(skill), original);
    assert.equal(existsSync(join(target, addedPath)), false);
    const after = snapshot(target);
    const repeated = run(["recover", "--host", "kimi-code", "--target", target, "--yes"]);
    assert.equal(repeated.status, 0, repeated.stderr);
    assert.deepEqual(snapshot(target), after);
});


test("first-install recovery removes a transaction-created installation identity", async t => {
    const target = temporary(t);
    const installModule = await import(join(root, "packages/validator/dist/packages/cli/src/install.js"));
    assert.equal(typeof (installModule as any).ensureInstallation, "function", "installation identity creator is unavailable");
    const installation = (installModule as any).ensureInstallation(target, "kimi-code");
    assert.equal(installation.existed, false);
    const path = ".kimi-code/skills/find-usage/SKILL.md";
    const content = "first partial install\n";
    const nextLock = {
        schemaVersion: "weave.install-lock/v1",
        host: "kimi-code",
        installationId: installation.value.installationId,
        capabilities: { "weave.design.find-usage": "1.0.0" },
        ownedFiles: { [path]: digest(content) },
    };
    const transaction = (installModule as any).beginTransaction({
        target,
        host: "kimi-code",
        operation: "install",
        files: [{ path, action: "write", afterHash: digest(content) }],
        previousLock: null,
        nextLock,
        installationExisted: installation.existed,
    });
    mkdirSync(join(target, path, ".."), { recursive: true });
    writeFileSync(join(target, path), content);
    const interruptedCopy = join(target, transaction.files[0].temporaryPath);
    writeFileSync(interruptedCopy, content);
    const result = run(["recover", "--host", "kimi-code", "--target", target, "--yes"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(target, path)), false);
    assert.equal(existsSync(interruptedCopy), false);
    assert.equal(existsSync(join(target, ".weave/installation.json")), false);
});
