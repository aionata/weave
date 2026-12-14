import assert from "node:assert/strict";
import { after, test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";

const testStateHome = mkdtempSync(join(tmpdir(), "weave-lifecycle-state-"));
process.env.WEAVE_STATE_HOME = testStateHome;
after(() => rmSync(testStateHome, { recursive: true, force: true }));
const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
function temporary(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-lifecycle-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}
function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync("node", [cli, ...args], { encoding: "utf8", cwd: root });
}
function install(target: string, id = "weave.design.find-usage"): void {
    const result = run(["install", "--host", "kimi-code", "--target", target, "--id", id, "--yes"]);
    assert.equal(result.status, 0, result.stderr);
}

test("uninstall rejects traversal lock paths and preserves outside files", t => {
    const base = temporary(t);
    const target = join(base, "target");
    mkdirSync(join(target, ".weave"), { recursive: true });
    const outside = join(base, "outside.txt");
    writeFileSync(outside, "preserve\n");
    const digest = createHash("sha256").update(readFileSync(outside)).digest("hex");
    writeFileSync(join(target, ".weave/lock.json"), JSON.stringify({ schemaVersion: "weave.install-lock/v1", host: "kimi-code", capabilities: {}, ownedFiles: { "../outside.txt": digest } }));
    const result = run(["uninstall", "--host", "kimi-code", "--target", target, "--yes"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /unsafe|traversal|outside/i);
    assert.equal(readFileSync(outside, "utf8"), "preserve\n");
    assert.ok(existsSync(join(target, ".weave/lock.json")));
});

test("install rejects a symlinked parent instead of writing outside the target", t => {
    const base = temporary(t);
    const target = join(base, "target");
    const external = join(base, "external");
    mkdirSync(target);
    mkdirSync(external);
    symlinkSync(external, join(target, ".kimi-code"), "dir");
    const result = run(["install", "--host", "kimi-code", "--target", target, "--id", "weave.design.find-usage", "--yes"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /symlink/i);
    assert.equal(existsSync(join(external, "skills/find-usage/SKILL.md")), false);
    assert.equal(existsSync(join(target, ".weave/lock.json")), false);
});

test("update reconciles removed capabilities without leaving unmanaged stale skills", t => {
    const target = temporary(t);
    install(target);
    const oldSkill = join(target, ".kimi-code/skills/find-usage/SKILL.md");
    assert.ok(existsSync(oldSkill));
    const result = run(["update", "--host", "kimi-code", "--target", target, "--id", "weave.design.design-patterns", "--yes"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(oldSkill), false);
    assert.ok(existsSync(join(target, ".kimi-code/skills/design-patterns/SKILL.md")));
    const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
    assert.equal(Object.keys(lock.capabilities).includes("weave.design.find-usage"), false);
    assert.ok(!Object.keys(lock.ownedFiles).some(path => path.includes("find-usage")));
});

test("doctor reports an interrupted transaction without restoring or deleting files", t => {
    const target = temporary(t);
    install(target);
    const skillRelative = ".kimi-code/skills/find-usage/SKILL.md";
    const addedRelative = ".kimi-code/skills/design-patterns/SKILL.md";
    const skill = join(target, skillRelative);
    const interrupted = "interrupted new content\n";
    const recovery = join(target, ".weave/recovery");
    mkdirSync(recovery, { recursive: true });
    writeFileSync(skill, interrupted);
    mkdirSync(join(target, addedRelative, ".."), { recursive: true });
    writeFileSync(join(target, addedRelative), "partially added\n");
    writeFileSync(join(recovery, "active.json"), JSON.stringify({ schemaVersion: "weave.install-transaction/v1", host: "kimi-code", status: "applying", files: [{ path: skillRelative, existed: true }, { path: addedRelative, existed: false }], lockExisted: true }));
    const result = run(["doctor", "--host", "kimi-code", "--target", target, "--json"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).recoveryRequired, true);
    assert.equal(readFileSync(skill, "utf8"), interrupted);
    assert.equal(readFileSync(join(target, addedRelative), "utf8"), "partially added\n");
    assert.ok(existsSync(join(recovery, "active.json")));
});

test("uninstall rejects individual selection instead of removing the whole installation", t => {
    const target = temporary(t);
    install(target, "weave.design.find-usage");
    const result = run(["uninstall", "--host", "kimi-code", "--target", target, "--id", "weave.design.find-usage", "--yes"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /selective|individual|unsupported/i);
    assert.ok(existsSync(join(target, ".kimi-code/skills/find-usage/SKILL.md")));
    assert.ok(existsSync(join(target, ".weave/lock.json")));
});

test("doctor refuses unsafe recovery paths without touching outside files", t => {
    const base = temporary(t);
    const target = join(base, "target");
    const outside = join(base, "outside.txt");
    mkdirSync(join(target, ".weave/recovery"), { recursive: true });
    writeFileSync(outside, "preserve\n");
    writeFileSync(join(target, ".weave/recovery/active.json"), JSON.stringify({ schemaVersion: "weave.install-transaction/v1", host: "kimi-code", status: "applying", files: [{ path: "../outside.txt", existed: false }], lockExisted: false }));
    const result = run(["doctor", "--host", "kimi-code", "--target", target, "--json"]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).recoveryRequired, true);
    assert.equal(readFileSync(outside, "utf8"), "preserve\n");
    assert.ok(existsSync(join(target, ".weave/recovery/active.json")));
});
