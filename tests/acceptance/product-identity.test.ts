import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { generateAdapter } from "../../adapters/shared/generate.js";
import { discoverCapabilities } from "../../packages/registry/src/generate.js";

const root = resolve(import.meta.dirname, "../../../../..");

test("canonical capabilities, schemas, packages, and CLI use WEAVE identity", () => {
    const registry = JSON.parse(readFileSync(resolve(root, "registry.json"), "utf8"));
    assert.equal(registry.schemaVersion, "weave.registry/v1");
    assert.equal(registry.capabilities.length, discoverCapabilities(root).length);
    for (const capability of registry.capabilities) {
        assert.match(capability.id, /^weave\./);
        const manifest = JSON.parse(readFileSync(resolve(root, capability.path, "capability.json"), "utf8"));
        assert.match(manifest.schemaVersion, /^weave\./);
        assert.match(manifest.id, /^weave\./);
    }
    const packs = JSON.parse(readFileSync(resolve(root, "catalogs/industry-packs.json"), "utf8"));
    assert.ok(packs.packs.every((pack: { id: string }) => pack.id.startsWith("weave.industry.")));
    assert.equal(JSON.parse(readFileSync(resolve(root, "packages/validator/package.json"), "utf8")).name, "weave-validator");
    const cli = JSON.parse(readFileSync(resolve(root, "packages/cli/package.json"), "utf8"));
    assert.equal(cli.name, "weave-cli");
    assert.equal(cli.bin.weave, "bin/weave.js");
    assert.ok(existsSync(resolve(root, "packages/cli/bin/weave.js")));
    const help = spawnSync("node", [resolve(root, "packages/cli/bin/weave.js"), "--help"], { encoding: "utf8" });
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage: weave/);
});

test("presentation and generated host packages use WEAVE with Aionata endorsement", (t: TestContext) => {
    const readme = readFileSync(resolve(root, "README.md"), "utf8");
    assert.match(readme, /WEAVE/);
    assert.match(readme, /by Aionata Labs/);
    assert.match(readme, /Build once\. Weave together\. Reuse everywhere\./);
    const directory = mkdtempSync(join(tmpdir(), "weave-identity-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const report = generateAdapter({ root, host: "codex", output: directory, ids: ["weave.design.find-usage"] });
    assert.ok(existsSync(join(directory, "weave-generation.json")));
    assert.equal(JSON.parse(readFileSync(join(directory, ".codex-plugin/plugin.json"), "utf8")).name, "weave");
    assert.equal(report.capabilities[0].id, "weave.design.find-usage");
    assert.ok(existsSync(join(directory, ".agents/skills/find-usage/SKILL.md")));
});

test("current source and evidence contain only first-version WEAVE identity", () => {
    const script = `
import json, re, sys
from pathlib import Path
root = Path(sys.argv[1])
identifier = re.compile(r"\\b" + "a" + "et" + "\\b", re.I)
terms = re.compile("previous " + "name|former " + "name|re" + "brand", re.I)
findings = []
for path in root.rglob("*"):
    relative = path.relative_to(root)
    if any(part in {".git", "node_modules", "dist", "__pycache__"} for part in relative.parts):
        continue
    if identifier.search(relative.as_posix()):
        findings.append(str(relative))
    if not path.is_file() or path.suffix == ".pyc":
        continue
    try:
        text = path.read_text()
    except (UnicodeDecodeError, OSError):
        continue
    if identifier.search(text) or terms.search(text):
        findings.append(str(relative))
print(json.dumps({"findings": sorted(set(findings))}))
raise SystemExit(1 if findings else 0)
`;
    const result = spawnSync("python3", ["-c", script, root], { encoding: "utf8" });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});
