import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { discoverCapabilities } from "../../packages/registry/src/generate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const read = (path: string): string => readFileSync(resolve(root, path), "utf8");

test("onboarding documentation is complete and local Markdown links resolve", () => {
    const documents = ["README.md", "CONTRIBUTING.md", "SECURITY.md", "docs/getting-started/quickstart.md", "docs/concepts/capabilities.md", "docs/concepts/plugins.md", "docs/concepts/workflows.md", "docs/plugin-development/README.md", "docs/skill-development/README.md", "docs/workflow-development/README.md", "docs/compatibility/matrix.md", "docs/release-process.md", "docs/release/public-operations.md", "docs/governance/maintainer-guide.md", "docs/governance/review-checklist.md", "docs/governance/review-policy.md", "docs/governance/ip-and-licensing.md", "docs/security/vulnerability-response.md", "docs/security/incident-triage.md"];
    for (const path of documents) assert.ok(read(path).length > 200, path);
    for (const path of documents) {
        for (const match of read(path).matchAll(/\[[^]]+\]\(([^)]+)\)/g)) {
            const link = match[1].split("#")[0];
            if (!link || /^[a-z]+:/i.test(link)) continue;
            const base = path === "README.md" ? root : resolve(root, path, "..");
            assert.ok(existsSync(resolve(base, link)), `${path}: broken link ${link}`);
        }
    }
});

test("CI and release workflows execute structural, script, adapter, secret, and license checks", () => {
    const ci = read(".github/workflows/validate.yml");
    for (const expected of ["npm --prefix packages/validator ci", "npm --prefix packages/validator test", "packages/registry/src/cli.js", "validate-generated.py", "scan-secrets.py", "check-licenses.py"]) assert.ok(ci.includes(expected), expected);
    const release = read(".github/workflows/release.yml");
    for (const workflow of [ci, release]) assert.equal(workflow.includes("validate-packs.py"), false);
    for (const workflow of [ci, release]) {
        for (const expected of ["ripgrep", "playwright install --with-deps chromium", "CHROMIUM_PATH"]) assert.ok(workflow.includes(expected), expected);
    }
    assert.ok(release.includes("workflow_dispatch"));
    assert.ok(release.includes("check-release.py"));
    assert.ok(release.includes("--release"));
});

test("community templates require scope, dependencies, evidence, compatibility, and ownership", () => {
    const directory = resolve(root, ".github/ISSUE_TEMPLATE");
    const files = readdirSync(directory);
    for (const type of ["skill", "plugin", "agent", "workflow", "integration", "host-adapter"]) assert.ok(files.some(file => file.includes(type)), type);
    const pr = read(".github/PULL_REQUEST_TEMPLATE.md");
    for (const expected of ["Purpose", "Dependencies", "Tests", "Compatibility", "Licensing", "ownership"]) assert.ok(pr.includes(expected), expected);
    const contributing = read("CONTRIBUTING.md");
    assert.ok(contributing.includes("maintainer"));
    assert.ok(contributing.includes("Verified"));
});

test("secret and license checks detect fixtures without certifying public release", () => {
    const secrets = spawnSync("python3", [resolve(root, "scripts/security/scan-secrets.py"), "--self-test"], { encoding: "utf8" });
    assert.equal(secrets.status, 0, secrets.stderr);
    assert.equal(JSON.parse(secrets.stdout).fixtureDetected, true);
    const repo = spawnSync("python3", [resolve(root, "scripts/security/scan-secrets.py")], { encoding: "utf8", cwd: root });
    assert.equal(repo.status, 0, repo.stderr);
    const licenses = spawnSync("python3", [resolve(root, "scripts/release/check-licenses.py")], { encoding: "utf8", cwd: root });
    assert.equal(licenses.status, 0, licenses.stderr);
    assert.equal(JSON.parse(licenses.stdout).publicReleaseApproved, true);
    const strict = spawnSync("python3", [resolve(root, "scripts/release/check-licenses.py"), "--release"], { encoding: "utf8", cwd: root });
    assert.equal(strict.status, 0);
});

test("current source inventory retains canonical capabilities and public safety policies", () => {
    const registry = JSON.parse(read("registry.json"));
    const canonicalCapabilities = discoverCapabilities(root);
    assert.equal(canonicalCapabilities.length, 75);
    assert.equal(registry.capabilities.length, 75);
    assert.deepEqual(
        registry.capabilities.map((item: { id: string }) => item.id).sort(),
        canonicalCapabilities.map(item => item.id).sort(),
    );
    assert.ok(read("LICENSE").includes("MIT License"));
    assert.match(read("SECURITY.md"), /GitHub private vulnerability reporting is enabled/);
    assert.match(read("docs/release/public-operations.md"), /RELEASE AND DISTRIBUTION NOT APPROVED/);
    assert.equal(JSON.parse(read("packages/validator/package.json")).version, "1.0.0");
});


test("release generator keeps execution evidence outside the static candidate manifest", t => {
    const base = mkdtempSync(join(tmpdir(), "weave-current-release-evidence-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    let staticManifest: Buffer | null = null;
    for (const recorded of [false, true]) {
        const directory = join(base, recorded ? "recorded" : "unrecorded");
        mkdirSync(join(directory, "scripts/release"), { recursive: true });
        for (const name of ["build-release.py", "check-release.py"]) cpSync(resolve(root, "scripts/release", name), join(directory, "scripts/release", name));
        writeFileSync(join(directory, "registry.json"), JSON.stringify({ capabilities: [] }));
        for (const child of ["core", "forge", "enterprise", "catalogs", "schemas"]) mkdirSync(join(directory, child));
        if (recorded) {
            const evidenceDirectory = join(directory, "releases/v1.0.0/evidence");
            mkdirSync(evidenceDirectory, { recursive: true });
            writeFileSync(join(evidenceDirectory, "gate-a-current.json"), JSON.stringify({
                schemaVersion: "weave.gate-a-current-evidence/v1",
                sourceIdentity: { status: "PENDING_HUMAN_AUTHORIZED_SOURCE_FREEZE", gitCommit: null, sourceSnapshotSha256: null },
                candidate: { version: "1.0.0", sha256: "a".repeat(64), files: 638 },
                toolchain: { node: "20.19.4", npm: "10.8.2", python: "3.14.7", typescript: "5.9.3" },
                validation: {
                    command: "npm --prefix packages/validator test",
                    runs: [{ exit: 0, tests: 321, pass: 321, fail: 0, cancelled: 0, skipped: 0, todo: 0, recordedAt: "2026-12-14T00:00:00Z", environment: "test-fixture" }],
                },
            }));
        }
        const result = spawnSync("python3", [join(directory, "scripts/release/build-release.py")], { encoding: "utf8", cwd: directory });
        assert.equal(result.status, 0, result.stderr);
        const manifestBytes = readFileSync(join(directory, "releases/v1.0.0/manifest.json"));
        const manifest = JSON.parse(manifestBytes.toString());
        const notes = readFileSync(join(directory, "releases/v1.0.0/release-notes.md"), "utf8");
        const readiness = readFileSync(join(directory, "releases/v1.0.0/readiness.md"), "utf8");
        assert.equal("industryPacks" in manifest, false);
        assert.equal("demos" in manifest, false);
        assert.equal("industryPacks" in manifest.phase8Qualification, false);
        assert.doesNotMatch(notes, /industry knowledge packs/);
        assert.ok(readiness.includes("The registry contains 0 capabilities."));
        assert.equal(manifest.validation.testsPassed, null);
        assert.equal(manifest.validation.executionRecord, "releases/v1.0.0/evidence/gate-a-current.json");
        assert.equal(manifest.sourceIdentity.status, "PENDING_EXTERNAL_BINDING");
        assert.equal(manifestBytes.includes(Buffer.from("a".repeat(64))), false);
        if (!staticManifest) staticManifest = manifestBytes;
        else assert.deepEqual(manifestBytes, staticManifest, "execution evidence must not alter the packaged manifest");
        const checkResult: import("node:child_process").SpawnSyncReturns<string> = spawnSync("python3", [join(directory, "scripts/release/check-release.py")], { encoding: "utf8", cwd: directory });
        assert.equal(checkResult.status, 0, checkResult.stderr);
        assert.equal(JSON.parse(checkResult.stdout).reproducible, true);
        assert.equal(JSON.parse(checkResult.stdout).publicReleaseApproved, false);
        if (recorded) assert.match(notes, /321\/321/);
        else assert.match(notes, /No current Gate A execution record/);
    }

    const directory = join(base, "recorded");
    const previousManifest = readFileSync(join(directory, "releases/v1.0.0/manifest.json"));
    const scoped = spawnSync("python3", [join(directory, "scripts/release/build-release.py"), "--version", "1.0.1"], { encoding: "utf8", cwd: directory });
    assert.equal(scoped.status, 0, scoped.stderr);
    const scopedManifest = JSON.parse(readFileSync(join(directory, "releases/v1.0.1/manifest.json"), "utf8"));
    assert.equal(scopedManifest.version, "1.0.1");
    assert.equal(scopedManifest.validation.hostExecution, false);
    assert.equal(scopedManifest.validation.executionRecord, "releases/v1.0.1/evidence/gate-a-current.json");
    assert.equal(scopedManifest.phase8Qualification.maintainerSignoffIntent, false);
    assert.equal(scopedManifest.gateA.distributionAuthorized, false);
    assert.deepEqual(readFileSync(join(directory, "releases/v1.0.0/manifest.json")), previousManifest);
});

test("legacy registry and release readers reject external manifests before reading", t => {
    const base = mkdtempSync(join(tmpdir(), "weave-manifest-readers-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    for (const reader of ["core", "license", "release"]) {
        const directory = join(base, reader);
        const capability = join(directory, "core/skills/example");
        mkdirSync(capability, { recursive: true });
        const external = join(directory, "external.json");
        writeFileSync(external, JSON.stringify({ id: "weave.test.external" }));
        symlinkSync(external, join(capability, "capability.json"));
        let command: string[];
        if (reader === "core") {
            mkdirSync(join(directory, "core/integrations"), { recursive: true });
            mkdirSync(join(directory, "core/scripts"), { recursive: true });
            cpSync(resolve(root, "core/scripts/build-registry.mjs"), join(directory, "core/scripts/build-registry.mjs"));
            command = [process.execPath, join(directory, "core/scripts/build-registry.mjs")];
        } else {
            const name = reader === "license" ? "check-licenses.py" : "build-release.py";
            mkdirSync(join(directory, "scripts/release"), { recursive: true });
            cpSync(resolve(root, "scripts/release", name), join(directory, "scripts/release", name));
            if (reader === "license") cpSync(resolve(root, "LICENSE"), join(directory, "LICENSE"));
            else {
                writeFileSync(join(directory, "registry.json"), JSON.stringify({ capabilities: [] }));
                for (const child of ["catalogs", "schemas"]) mkdirSync(join(directory, child));
            }
            command = ["python3", join(directory, "scripts/release", name)];
        }
        const result = spawnSync(command[0], command.slice(1), { encoding: "utf8", cwd: directory });
        assert.notEqual(result.status, 0, reader);
        assert.match(`${result.stdout}\n${result.stderr}`, /escape|symlink|containment/i, reader);
    }
});
