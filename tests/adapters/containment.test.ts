import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { join, relative, resolve } from "node:path";
import { generateAdapter } from "../../adapters/shared/generate.js";

const root = resolve(import.meta.dirname, "../../../../..");

function fixture(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-adapter-source-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    for (const name of ["core", "forge", "enterprise", "schemas"]) cpSync(resolve(root, name), join(directory, name), { recursive: true });
    for (const name of ["LICENSE", "THIRD_PARTY_NOTICES.md"]) cpSync(resolve(root, name), join(directory, name));
    return directory;
}

function output(t: TestContext, parent = ""): string {
    const directory = parent || mkdtempSync(join(tmpdir(), "weave-adapter-output-"));
    if (!parent) t.after(() => rmSync(directory, { recursive: true, force: true }));
    mkdirSync(directory, { recursive: true });
    return join(directory, "output");
}

function changeName(source: string, path: string, name: string): void {
    const manifestPath = join(source, path, "capability.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.name = name;
    writeFileSync(manifestPath, JSON.stringify(manifest));
}

function snapshot(directory: string): Record<string, string> {
    if (!existsSync(directory)) return {};
    const result: Record<string, string> = {};
    const visit = (current: string): void => {
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            const path = join(current, entry.name);
            if (entry.isDirectory()) visit(path);
            else if (entry.isFile()) result[relative(directory, path)] = createHash("sha256").update(readFileSync(path)).digest("hex");
        }
    };
    visit(directory);
    return result;
}

for (const [title, path, id, name] of [
    ["skill traversal", "core/skills/design/find-usage", "weave.design.find-usage", "../../../escaped"],
    ["absolute skill name", "core/skills/design/find-usage", "weave.design.find-usage", "/tmp/escaped"],
    ["workflow traversal", "enterprise/workflows/problem-to-poc", "weave.enterprise.problem-to-poc", "../../../escaped"],
    ["integration traversal", "enterprise/integrations/rest-connector", "weave.integration.rest-connector", "../../../escaped"],
] as const) {
    test(`rejects ${title} before producing output`, t => {
        const source = fixture(t);
        const destination = output(t);
        changeName(source, path, name);
        assert.throws(() => generateAdapter({ root: source, host: "kimi-code", output: destination, ids: [id] }));
        assert.equal(existsSync(destination) ? readdirSync(destination).length : 0, 0);
    });
}

test("symlinked output parents cannot redirect generation outside the output root", t => {
    const source = fixture(t);
    const base = mkdtempSync(join(tmpdir(), "weave-adapter-link-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const external = join(base, "external");
    mkdirSync(external);
    writeFileSync(join(external, "user.txt"), "preserve\n");
    symlinkSync(external, join(base, "linked"), "dir");
    const before = snapshot(external);
    assert.throws(() => generateAdapter({ root: source, host: "kimi-code", output: join(base, "linked/output"), ids: ["weave.design.find-usage"] }), /symlink/i);
    assert.deepEqual(snapshot(external), before);
});

test("duplicate generated destinations fail before partial output", t => {
    const source = fixture(t);
    const first = "core/skills/design/find-usage";
    const second = "core/skills/design/design-patterns";
    changeName(source, second, "find-usage");
    const skillPath = join(source, second, "SKILL.md");
    writeFileSync(skillPath, readFileSync(skillPath, "utf8").replace("name: design-patterns", "name: find-usage"));
    const destination = output(t);
    assert.throws(() => generateAdapter({ root: source, host: "kimi-code", output: destination, ids: ["weave.design.find-usage", "weave.design.design-patterns"] }), /destination|duplicate|collision/i);
    assert.equal(existsSync(destination) ? readdirSync(destination).length : 0, 0);
});

test("normal generation is deterministic and reports only contained files", t => {
    const source = fixture(t);
    const first = output(t);
    const second = output(t);
    const ids = ["weave.design.find-usage", "weave.enterprise.solution-evaluation"];
    generateAdapter({ root: source, host: "kimi-code", output: first, ids });
    generateAdapter({ root: source, host: "kimi-code", output: second, ids });
    assert.deepEqual(snapshot(first), snapshot(second));
    const report = JSON.parse(readFileSync(join(first, "weave-generation.json"), "utf8"));
    for (const path of report.files) {
        assert.equal(path.startsWith("/"), false);
        assert.equal(path.split(/[\\/]/).includes(".."), false);
        assert.ok(existsSync(join(first, path)), path);
    }
});

test("validator and adapter reject the same parent-directory symlink escape", t => {
    const source = fixture(t);
    const capability = join(source, "core/skills/design/find-usage");
    const outside = join(source, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "external.md"), "outside\n");
    mkdirSync(join(capability, "references"), { recursive: true });
    symlinkSync(outside, join(capability, "references/linked"), "dir");
    const manifestPath = join(capability, "capability.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.references.push("references/linked/external.md");
    writeFileSync(manifestPath, JSON.stringify(manifest));
    const destination = output(t);
    assert.throws(() => generateAdapter({ root: source, host: "kimi-code", output: destination, ids: ["weave.design.find-usage"] }), /symlink|escape/i);
    assert.equal(existsSync(destination) ? readdirSync(destination).length : 0, 0);
});

test("safe internal symlinks are materialized as contained regular files", t => {
    const source = fixture(t);
    const capability = join(source, "core/skills/design/find-usage");
    symlinkSync("workflow.md", join(capability, "examples/linked.md"));
    const manifestPath = join(capability, "capability.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.examples.push("examples/linked.md");
    writeFileSync(manifestPath, JSON.stringify(manifest));
    const destination = output(t);
    generateAdapter({ root: source, host: "kimi-code", output: destination, ids: ["weave.design.find-usage"] });
    const linked = join(destination, ".kimi-code/skills/find-usage/examples/linked.md");
    assert.ok(lstatSync(linked).isFile());
    assert.equal(lstatSync(linked).isSymbolicLink(), false);
    assert.equal(readFileSync(linked, "utf8"), readFileSync(join(capability, "examples/workflow.md"), "utf8"));
});


test("direct adapter CLI rejects a symlink above an existing nested output directory", t => {
    const base = mkdtempSync(join(tmpdir(), "weave-adapter-existing-ancestor-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const external = join(base, "external");
    mkdirSync(join(external, "existing"), { recursive: true });
    writeFileSync(join(external, "existing/user.txt"), "preserve\n");
    symlinkSync(external, join(base, "linked"), "dir");
    const destination = join(base, "linked/existing/output");
    const result = spawnSync("node", [resolve(root, "packages/validator/dist/adapters/shared/cli.js"), "--host", "kimi-code", "--out", destination, "--id", "weave.design.find-usage"], { encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /symlink/i);
    assert.equal(existsSync(join(external, "existing/output")), false);
    assert.equal(readFileSync(join(external, "existing/user.txt"), "utf8"), "preserve\n");
});

test("multiple nested symlinks cannot redirect adapter output", t => {
    const source = fixture(t);
    const base = mkdtempSync(join(tmpdir(), "weave-adapter-multiple-links-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const firstExternal = join(base, "first-external");
    const secondExternal = join(base, "second-external");
    mkdirSync(firstExternal);
    mkdirSync(join(secondExternal, "existing"), { recursive: true });
    symlinkSync(secondExternal, join(firstExternal, "second-link"), "dir");
    symlinkSync(firstExternal, join(base, "first-link"), "dir");
    assert.throws(() => generateAdapter({ root: source, host: "kimi-code", output: join(base, "first-link/second-link/existing/output"), ids: ["weave.design.find-usage"] }), /symlink/i);
    assert.equal(existsSync(join(secondExternal, "existing/output")), false);
});

test("relative, broken, and cyclic output symlinks fail without outside writes", t => {
    for (const scenario of ["relative", "broken", "cycle"]) {
        const source = fixture(t);
        const base = mkdtempSync(join(tmpdir(), `weave-adapter-${scenario}-`));
        t.after(() => rmSync(base, { recursive: true, force: true }));
        const external = join(base, "external");
        mkdirSync(external);
        const link = join(base, "link");
        if (scenario === "relative") symlinkSync("external", link, "dir");
        if (scenario === "broken") symlinkSync("missing", link, "dir");
        if (scenario === "cycle") symlinkSync("link", link, "dir");
        assert.throws(() => generateAdapter({ root: source, host: "kimi-code", output: join(link, "output"), ids: ["weave.design.find-usage"] }), /symlink|symbolic|ELOOP/i);
        assert.deepEqual(readdirSync(external), []);
    }
});


test("direct adapter CLI rejects an external capability manifest with zero output", t => {
    const source = fixture(t);
    const capability = join(source, "core/skills/design/find-usage");
    const external = join(source, "external-capability.json");
    cpSync(join(capability, "capability.json"), external);
    rmSync(join(capability, "capability.json"));
    symlinkSync(external, join(capability, "capability.json"));
    const destination = output(t);
    assert.throws(() => generateAdapter({ root: source, host: "kimi-code", output: destination, ids: ["weave.design.find-usage"] }), /symlink|escape|containment/i);
    assert.equal(existsSync(destination) ? readdirSync(destination).length : 0, 0);
});
