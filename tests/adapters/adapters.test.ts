import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { generateAdapter, adapterDefinitions } from "../../adapters/shared/generate.js";

const root = resolve(import.meta.dirname, "../../../../..");
function output(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-adapter-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("Claude adapter preserves canonical skills and generates plugin and workflow fallbacks", t => {
    const directory = output(t);
    const report = generateAdapter({ root, host: "claude-code", output: directory, ids: ["weave.design.find-usage", "weave.enterprise.discovery-to-solution-blueprint"] });
    assert.equal(readFileSync(join(directory, "skills/find-usage/SKILL.md"), "utf8"), readFileSync(resolve(root, "core/skills/design/find-usage/SKILL.md"), "utf8"));
    assert.ok(existsSync(join(directory, ".claude-plugin/plugin.json")));
    assert.equal(readFileSync(join(directory, "LICENSE"), "utf8"), readFileSync(resolve(root, "LICENSE"), "utf8"));
    assert.equal(readFileSync(join(directory, "THIRD_PARTY_NOTICES.md"), "utf8"), readFileSync(resolve(root, "THIRD_PARTY_NOTICES.md"), "utf8"));
    assert.ok(existsSync(join(directory, "weave/workflows/discovery-to-solution-blueprint/WORKFLOW.md")));
    assert.equal(report.compatibility.status, "Untested");
    assert.equal(report.hostVersion, "2.1.308");
});

test("Codex adapter uses native skill discovery and does not assume Claude feature parity", t => {
    const directory = output(t);
    const report = generateAdapter({ root, host: "codex", output: directory, ids: ["weave.design.find-usage"] });
    assert.ok(existsSync(join(directory, ".agents/skills/find-usage/SKILL.md")));
    const plugin = JSON.parse(readFileSync(join(directory, ".codex-plugin/plugin.json"), "utf8"));
    assert.equal(plugin.skills, "./.agents/skills");
    assert.equal(adapterDefinitions.codex.features.agents, "manual-fallback");
    assert.equal(report.compatibility.status, "Untested");
    assert.equal(report.hostVersion, "0.177.3");
});

test("Kimi adapter uses documented project paths and explicit workflow fallbacks", t => {
    const directory = output(t);
    const report = generateAdapter({ root, host: "kimi-code", output: directory, ids: ["weave.design.find-usage", "weave.enterprise.solution-evaluation"] });
    assert.ok(existsSync(join(directory, ".kimi-code/skills/find-usage/SKILL.md")));
    assert.ok(existsSync(join(directory, "weave/workflows/solution-evaluation/WORKFLOW.md")));
    assert.equal(report.hostVersion, null);
    assert.equal(report.compatibility.status, "Untested");
    assert.ok(report.fallbacks.some(item => item.includes("sequential")));
});

test("adapter refuses nonempty outputs and unknown capabilities without partial generation", t => {
    const directory = output(t);
    assert.throws(() => generateAdapter({ root, host: "kimi-code", output: directory, ids: ["weave.unknown.missing"] }), /Unknown capability/);
    generateAdapter({ root, host: "kimi-code", output: directory, ids: ["weave.design.find-usage"] });
    assert.throws(() => generateAdapter({ root, host: "kimi-code", output: directory, ids: ["weave.design.find-usage"] }), /empty/);
});
