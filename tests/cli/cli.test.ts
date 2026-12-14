import assert from "node:assert/strict";
import { after, test, type TestContext } from "node:test";
import { resolve, join, relative } from "node:path";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";

const testStateHome = mkdtempSync(join(tmpdir(), "weave-cli-state-"));
process.env.WEAVE_STATE_HOME = testStateHome;
after(() => rmSync(testStateHome, { recursive: true, force: true }));
const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
function target(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-cli-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}
function run(args: string[]): SpawnSyncReturns<string> {
    return spawnSync("node", [cli, ...args], { encoding: "utf8", cwd: root });
}
function hashes(directory: string): Record<string, string> {
    const result: Record<string, string> = {};
    const visit = (current: string): void => {
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            const path = join(current, entry.name);
            if (entry.isDirectory()) visit(path);
            else if (entry.isFile()) result[relative(directory, path)] = createHash("sha256").update(readFileSync(path)).digest("hex");
        }
    };
    if (existsSync(directory)) visit(directory);
    return result;
}

test("list, search, info, and compatibility use registry metadata and filters", () => {
    const list = run(["list", "--edition", "CORE", "--json"]);
    assert.equal(list.status, 0, list.stderr);
    const listed = JSON.parse(list.stdout);
    assert.ok(listed.length > 20);
    assert.ok(listed.every((item: { edition: string }) => item.edition === "CORE"));
    const search = run(["search", "usage", "--json"]);
    assert.equal(search.status, 0, search.stderr);
    assert.ok(JSON.parse(search.stdout).some((item: { id: string }) => item.id === "weave.design.find-usage"));
    const info = run(["info", "weave.design.find-usage", "--json"]);
    assert.equal(JSON.parse(info.stdout).version, "1.0.0");
    const compatibility = run(["compatibility", "--host", "kimi-code", "--json"]);
    assert.ok(JSON.parse(compatibility.stdout).every((item: { status: string }) => item.status === "Untested"));
});

test("install defaults to a dry run and shows owned file changes without writing", t => {
    const directory = target(t);
    const result = run(["install", "--host", "kimi-code", "--target", directory, "--id", "weave.design.find-usage"]);
    assert.equal(result.status, 0, result.stderr);
    const plan = JSON.parse(result.stdout);
    assert.equal(plan.dryRun, true);
    assert.ok(plan.files.some((item: string) => item.includes("find-usage/SKILL.md")));
    assert.equal(existsSync(join(directory, ".kimi-code")), false);
});

test("pinned install, update, and uninstall manage only owned unchanged files", t => {
    const directory = target(t);
    const install = run(["install", "--host", "kimi-code", "--target", directory, "--id", "weave.design.find-usage", "--version", "1.0.0", "--yes"]);
    assert.equal(install.status, 0, install.stderr);
    const skill = join(directory, ".kimi-code/skills/find-usage/SKILL.md");
    assert.ok(existsSync(skill));
    const lock = JSON.parse(readFileSync(join(directory, ".weave/lock.json"), "utf8"));
    assert.equal(lock.capabilities["weave.design.find-usage"], "1.0.0");
    const update = run(["update", "--host", "kimi-code", "--target", directory, "--yes"]);
    assert.equal(update.status, 0, update.stderr);
    const uninstall = run(["uninstall", "--host", "kimi-code", "--target", directory, "--yes"]);
    assert.equal(uninstall.status, 0, uninstall.stderr);
    assert.equal(existsSync(skill), false);
    assert.equal(existsSync(join(directory, ".weave/lock.json")), false);
});

test("update and removal refuse modified installed content without deleting it", t => {
    const directory = target(t);
    assert.equal(run(["install", "--host", "kimi-code", "--target", directory, "--id", "weave.design.find-usage", "--yes"]).status, 0);
    const skill = join(directory, ".kimi-code/skills/find-usage/SKILL.md");
    writeFileSync(skill, "user-managed change\n");
    const update = run(["update", "--host", "kimi-code", "--target", directory, "--yes"]);
    assert.equal(update.status, 1);
    assert.match(update.stderr, /modified/);
    assert.equal(readFileSync(skill, "utf8"), "user-managed change\n");
    const uninstall = run(["uninstall", "--host", "kimi-code", "--target", directory, "--yes"]);
    assert.equal(uninstall.status, 1);
    assert.equal(readFileSync(skill, "utf8"), "user-managed change\n");
});

test("preflight conflict recovery leaves user files and other planned paths untouched", t => {
    const directory = target(t);
    const conflict = join(directory, ".kimi-code/skills/find-usage/SKILL.md");
    mkdirSync(join(directory, ".kimi-code/skills/find-usage"), { recursive: true });
    writeFileSync(conflict, "keep me\n", { flag: "w" });
    const result = run(["install", "--host", "kimi-code", "--target", directory, "--id", "weave.design.find-usage", "--yes"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /unowned/);
    assert.equal(readFileSync(conflict, "utf8"), "keep me\n");
    assert.equal(existsSync(join(directory, "weave-generation.json")), false);
    assert.equal(existsSync(join(directory, ".weave/lock.json")), false);
});

test("validate and doctor report structural results without claiming host compatibility", t => {
    const directory = target(t);
    const valid = run(["validate", "--json"]);
    assert.equal(valid.status, 0, valid.stderr);
    assert.equal(JSON.parse(valid.stdout).failures.length, 0);
    const doctor = run(["doctor", "--host", "kimi-code", "--target", directory, "--json"]);
    assert.equal(doctor.status, 0, doctor.stderr);
    const report = JSON.parse(doctor.stdout);
    assert.equal(report.compatibility, "Untested");
    assert.equal(report.hostInstalled, false);
});

test("package bin invokes the built CLI", () => {
    const result = spawnSync("node", [resolve(root, "packages/cli/bin/weave.js"), "info", "weave.design.find-usage", "--json"], { encoding: "utf8", cwd: root });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).id, "weave.design.find-usage");
});

test("version pinning rejects a version outside the registry", t => {
    const directory = target(t);
    const result = run(["install", "--host", "codex", "--target", directory, "--id", "weave.design.find-usage", "--version", "9.0.0", "--yes"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /version/i);
    assert.equal(existsSync(join(directory, ".codex-plugin")), false);
});


test("update without IDs preserves a one-capability installation exactly", t => {
    const directory = target(t);
    assert.equal(run(["install", "--host", "kimi-code", "--target", directory, "--id", "weave.design.find-usage", "--yes"]).status, 0);
    const path = join(directory, ".weave/lock.json");
    const before = JSON.parse(readFileSync(path, "utf8")).capabilities;
    const result = run(["update", "--host", "kimi-code", "--target", directory, "--yes"]);
    assert.equal(result.status, 0, result.stderr);
    const after = JSON.parse(readFileSync(path, "utf8")).capabilities;
    assert.deepEqual(after, before);
    assert.deepEqual(Object.keys(after), ["weave.design.find-usage"]);
});

test("update without IDs preserves workflow-only and integration-containing selections", t => {
    const registry = JSON.parse(readFileSync(resolve(root, "registry.json"), "utf8")).capabilities;
    const workflow = registry.find((item: Record<string, any>) => item.kind === "workflow").id;
    const selections = [[workflow], ["weave.design.find-usage", "weave.forge.github"]];
    for (const ids of selections) {
        const directory = target(t);
        const install = run(["install", "--host", "kimi-code", "--target", directory, ...ids.flatMap(id => ["--id", id]), "--yes"]);
        assert.equal(install.status, 0, install.stderr);
        const path = join(directory, ".weave/lock.json");
        const before = JSON.parse(readFileSync(path, "utf8")).capabilities;
        const update = run(["update", "--host", "kimi-code", "--target", directory, "--yes"]);
        assert.equal(update.status, 0, update.stderr);
        assert.deepEqual(JSON.parse(readFileSync(path, "utf8")).capabilities, before);
        assert.ok(before[workflow] || before["weave.forge.github"]);
    }
});

test("explicit update IDs replace the selection and remove only previously owned unselected content", t => {
    const directory = target(t);
    assert.equal(run(["install", "--host", "kimi-code", "--target", directory, "--id", "weave.design.find-usage", "--yes"]).status, 0);
    const update = run(["update", "--host", "kimi-code", "--target", directory, "--id", "weave.git.create-mr", "--yes"]);
    assert.equal(update.status, 0, update.stderr);
    const capabilities = JSON.parse(readFileSync(join(directory, ".weave/lock.json"), "utf8")).capabilities;
    assert.ok(capabilities["weave.git.create-mr"]);
    assert.equal(capabilities["weave.design.find-usage"], undefined);
    assert.equal(existsSync(join(directory, ".kimi-code/skills/find-usage/SKILL.md")), false);
    assert.equal(existsSync(join(directory, ".kimi-code/skills/create-mr/SKILL.md")), true);
});

test("built CLI help succeeds and documents actual commands and flags", () => {
    for (const args of [["--help"], ["help"]]) {
        const result = run(args);
        assert.equal(result.status, 0, result.stderr);
        for (const command of ["list", "search", "info", "install", "update", "uninstall", "recover", "validate", "doctor", "compatibility"]) assert.ok(result.stdout.includes(command), `${command} missing from help`);
        for (const flag of ["--host", "--target", "--id", "--version", "--yes", "--edition", "--tag"]) assert.ok(result.stdout.includes(flag), `${flag} missing from help`);
    }
    const invalid = run(["not-a-command"]);
    assert.equal(invalid.status, 2);
    assert.match(invalid.stderr, /Usage:/);
    const packaged = spawnSync("node", [resolve(root, "packages/cli/bin/weave.js"), "--help"], { encoding: "utf8", cwd: root });
    assert.equal(packaged.status, 0, packaged.stderr);
    assert.match(packaged.stdout, /recovery|recover/);
});


test("empty lock capability selection rejects update without deleting managed content", t => {
    const directory = target(t);
    const install = run(["install", "--host", "kimi-code", "--target", directory, "--id", "weave.design.find-usage", "--yes"]);
    assert.equal(install.status, 0, install.stderr);
    const skill = join(directory, ".kimi-code/skills/find-usage/SKILL.md");
    const originalSkillHash = createHash("sha256").update(readFileSync(skill)).digest("hex");
    const lockPath = join(directory, ".weave/lock.json");
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    lock.capabilities = {};
    writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n");
    const beforeUpdate = hashes(directory);
    const result = run(["update", "--host", "kimi-code", "--target", directory, "--yes"]);
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /Invalid installation lock schema/);
    assert.deepEqual(hashes(directory), beforeUpdate);
    assert.equal(existsSync(skill), true);
    assert.equal(createHash("sha256").update(readFileSync(skill)).digest("hex"), originalSkillHash);
});
