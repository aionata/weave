import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { generateCatalogues, discoverCapabilities } from "../../packages/registry/src/generate.js";

const root = resolve(import.meta.dirname, "../../../../..");
function output(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-registry-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("discovers canonical manifests once with stable IDs and dependency metadata", () => {
    const capabilities = discoverCapabilities(root);
    assert.ok(capabilities.some(item => item.id === "weave.design.find-usage"));
    assert.ok(capabilities.some(item => item.id === "weave.enterprise.solution-evaluation"));
    assert.equal(new Set(capabilities.map(item => item.id)).size, capabilities.length);
    assert.deepEqual(capabilities.map(item => item.id), [...capabilities.map(item => item.id)].sort());
});

test("generates searchable edition catalogues and industry-pack catalogue from manifests", t => {
    const directory = output(t);
    const report = generateCatalogues(root, directory);
    const all = JSON.parse(readFileSync(join(directory, "catalogs/all.json"), "utf8"));
    const core = JSON.parse(readFileSync(join(directory, "catalogs/core.json"), "utf8"));
    const enterprise = JSON.parse(readFileSync(join(directory, "catalogs/enterprise.json"), "utf8"));
    const packs = JSON.parse(readFileSync(join(directory, "catalogs/industry-packs.json"), "utf8"));
    assert.ok(all.capabilities.length > 50);
    assert.ok(core.capabilities.every((item: { edition: string }) => item.edition === "CORE"));
    assert.ok(enterprise.capabilities.every((item: { edition: string }) => item.edition === "ENTERPRISE"));
    assert.equal(packs.packs.length, 6);
    assert.ok(all.capabilities.every((item: { license: string; compatibility: unknown[] }) => item.license === "MIT" && item.compatibility));
    assert.equal(report.duplicateIds, 0);
});

test("registry generation is deterministic and refuses duplicate IDs", t => {
    const directory = output(t);
    generateCatalogues(root, directory);
    const before = readFileSync(join(directory, "registry.json"), "utf8");
    generateCatalogues(root, directory);
    assert.equal(readFileSync(join(directory, "registry.json"), "utf8"), before);
    const fake = join(directory, "fake");
    writeFileSync(join(directory, "input.json"), JSON.stringify({ capabilities: [{ id: "duplicate", path: fake }, { id: "duplicate", path: fake }] }));
    assert.throws(() => generateCatalogues(root, directory, join(directory, "input.json")), /Duplicate/);
});


test("registry discovery rejects an external manifest before reading it", t => {
    const directory = mkdtempSync(join(tmpdir(), "weave-registry-manifest-link-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const capability = join(directory, "core/skills/test/example");
    mkdirSync(capability, { recursive: true });
    const external = join(directory, "external.json");
    writeFileSync(external, JSON.stringify({ id: "weave.test.external", kind: "skill" }));
    symlinkSync(external, join(capability, "capability.json"));
    assert.throws(() => discoverCapabilities(directory), /symlink|escape|containment/i);
});

test("registry discovery accepts a normal manifest and an internal manifest symlink", t => {
    const directory = mkdtempSync(join(tmpdir(), "weave-registry-normal-manifest-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    for (const name of ["normal", "internal"]) {
        const capability = join(directory, "core/skills/test", name);
        mkdirSync(capability, { recursive: true });
        writeFileSync(join(capability, "capability.json"), JSON.stringify({ id: `weave.test.${name}`, kind: "skill" }));
    }
    cpSync(join(directory, "core/skills/test/internal/capability.json"), join(directory, "core/skills/test/internal/internal.json"));
    rmSync(join(directory, "core/skills/test/internal/capability.json"));
    symlinkSync("internal.json", join(directory, "core/skills/test/internal/capability.json"));
    assert.deepEqual(discoverCapabilities(directory).map(item => item.id), ["weave.test.internal", "weave.test.normal"]);
});
