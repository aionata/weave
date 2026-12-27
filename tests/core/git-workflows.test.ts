import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "../../../../..");
const skills: Record<string, string> = {
    "git-pr-diff": "git",
    "clean-changed-files": "testing",
    "incremental-development": "testing",
    "test-output-to-logfile": "testing",
    "fix-test-contexts": "testing",
    "generate-tests": "testing",
    "git-commit": "git",
    "create-mr": "git",
    "fix-mr": "git",
    "organize-commits": "git",
    "review-for-regressions": "review",
    "review-your-work": "review",
};

function git(cwd: string, args: string[]): string {
    const result = spawnSync("git", args, { cwd, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
}

function scenario(name: string): { skillId: string; scenarios: { id: string; input: Record<string, any>; expected: Record<string, any> }[] } {
    return JSON.parse(readFileSync(resolve(root, "core/skills", skills[name], name, "tests/scenarios.json"), "utf8"));
}

test("all Git workflow scenarios have concrete inputs and expected results", () => {
    for (const name of Object.keys(skills)) {
        const value = scenario(name);
        assert.equal(value.skillId, `weave.${skills[name]}.${name}`);
        assert.ok(value.scenarios.length >= 2, `${name} needs success and failure scenarios`);
        const ids = value.scenarios.map(item => item.id);
        assert.equal(new Set(ids).size, ids.length);
        for (const item of value.scenarios) {
            assert.ok(item.input && Object.keys(item.input).length > 0, `${name}/${item.id} needs concrete input`);
            assert.ok(item.expected && Object.keys(item.expected).length > 0, `${name}/${item.id} needs expected output`);
        }
    }
});

test("merge-base diff excludes unrelated upstream changes", t => {
    const repository = mkdtempSync(join(tmpdir(), "weave-merge-base-"));
    t.after(() => rmSync(repository, { recursive: true, force: true }));
    git(repository, ["init", "--initial-branch=main"]);
    git(repository, ["config", "user.email", "weave@example.test"]);
    git(repository, ["config", "user.name", "WEAVE Test"]);
    writeFileSync(join(repository, "base.txt"), "base\n");
    git(repository, ["add", "base.txt"]);
    git(repository, ["commit", "--signoff", "-m", "feat: add base"]);
    git(repository, ["checkout", "-b", "feature"]);
    writeFileSync(join(repository, "feature.txt"), "feature\n");
    git(repository, ["add", "feature.txt"]);
    git(repository, ["commit", "--signoff", "-m", "feat: add feature"]);
    git(repository, ["checkout", "main"]);
    writeFileSync(join(repository, "upstream.txt"), "upstream\n");
    git(repository, ["add", "upstream.txt"]);
    git(repository, ["commit", "--signoff", "-m", "feat: add upstream"]);
    const base = git(repository, ["merge-base", "main", "feature"]);
    const changed = git(repository, ["diff", "--name-only", `${base}..feature`]).split(/\r?\n/);
    assert.deepEqual(changed, ["feature.txt"]);
    assert.equal(scenario("git-pr-diff").scenarios.some(item => item.expected.changedFiles?.includes("feature.txt")), true);
});

test("commit signoff is present in the actual commit message", t => {
    const repository = mkdtempSync(join(tmpdir(), "weave-signoff-"));
    t.after(() => rmSync(repository, { recursive: true, force: true }));
    git(repository, ["init", "--initial-branch=main"]);
    git(repository, ["config", "user.email", "weave@example.test"]);
    git(repository, ["config", "user.name", "WEAVE Test"]);
    writeFileSync(join(repository, "change.txt"), "change\n");
    git(repository, ["add", "change.txt"]);
    git(repository, ["commit", "--signoff", "-m", "feat: add change"]);
    const message = git(repository, ["log", "-1", "--format=%B"]);
    assert.match(message, /Signed-off-by: WEAVE Test <weave@example.test>/);
    assert.equal(scenario("git-commit").scenarios.some(item => item.expected.signoff === true), true);
});

test("log capture preserves exact status and output", () => {
    const item = scenario("test-output-to-logfile").scenarios.find(item => item.id === "failing-command");
    assert.ok(item);
    const directory = mkdtempSync(join(tmpdir(), "weave-log-"));
    try {
        const log = join(directory, "command.log");
        const result = spawnSync(item.input.command[0], item.input.command.slice(1), { encoding: "utf8" });
        writeFileSync(log, `${result.stdout}${result.stderr}`);
        assert.equal(result.status, item.expected.exitStatus);
        assert.match(readFileSync(log, "utf8"), new RegExp(item.expected.logContains));
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
});

test("forge workflows declare both provider integrations and unavailable fallbacks", () => {
    for (const name of ["create-mr", "fix-mr"]) {
        const manifest = JSON.parse(readFileSync(resolve(root, "core/skills/git", name, "capability.json"), "utf8")) as { dependencies: { integrations: { id: string; fallback?: string }[] }; safety: { externalWrites: string } };
        const integrations = manifest.dependencies.integrations;
        assert.ok(integrations.some(item => item.id === "weave.forge.github" && item.fallback));
        assert.ok(integrations.some(item => item.id === "weave.forge.gitlab" && item.fallback));
        assert.equal(manifest.safety.externalWrites, "approval-required");
    }
});
