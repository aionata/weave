import assert from "node:assert/strict";
import { test } from "node:test";
import { join, resolve } from "node:path";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { generateAdapter } from "../../adapters/shared/generate.js";

const root = resolve(import.meta.dirname, "../../../../..");

test("canonical capabilities use neutral provenance and configurable provider contracts", () => {
    const registry = JSON.parse(readFileSync(resolve(root, "registry.json"), "utf8")) as { capabilities: { path: string }[] };
    for (const capability of registry.capabilities) {
        const manifest = JSON.parse(readFileSync(resolve(root, capability.path, "capability.json"), "utf8"));
        assert.deepEqual(manifest.provenance.sourcePaths, []);
    }
    const standard = readFileSync(resolve(root, "docs/standards/integration-standard.md"), "utf8");
    assert.match(standard, /Configurable MCP and plugin providers/);
    assert.match(standard, /no-provider/i);
});


test("fix-mr uses review-url without leaking host argument placeholders into generated hosts", () => {
    for (const host of ["claude-code", "codex", "kimi-code"] as const) {
        const output = mkdtempSync(join(tmpdir(), "weave-neutral-fix-mr-"));
        try {
            generateAdapter({ root, host, output, ids: ["weave.git.fix-mr"] });
            const skillRoot = host === "claude-code" ? "skills" : host === "codex" ? ".agents/skills" : ".kimi-code/skills";
            const skill = readFileSync(join(output, skillRoot, "fix-mr/SKILL.md"), "utf8");
            const manifest = readFileSync(join(output, skillRoot, "fix-mr/capability.json"), "utf8");
            assert.match(skill, /review-url/);
            assert.match(manifest, /review-url/);
            assert.doesNotMatch(`${skill}\n${manifest}`, /\$ARGUMENTS/);
        } finally {
            rmSync(output, { recursive: true, force: true });
        }
    }
});
