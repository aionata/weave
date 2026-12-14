import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join } from "node:path";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { validateCapabilities, type ValidationFailure } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const examples = [
    "templates/skill/command-output-log",
    "templates/agent/repository-reviewer",
    "templates/workflow/change-review",
    "templates/integration/issue-tracker",
];

function fixture(t: TestContext, source = "templates/skill/command-output-log"): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-validator-"));
    cpSync(resolve(root, source), directory, { recursive: true });
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

function manifest(directory: string): Record<string, any> {
    return JSON.parse(readFileSync(join(directory, "capability.json"), "utf8"));
}

function writeManifest(directory: string, value: Record<string, any>): void {
    writeFileSync(join(directory, "capability.json"), JSON.stringify(value, null, 2) + "\n");
}

function validate(directory: string): ValidationFailure[] {
    return validateCapabilities({ root, capabilityPaths: [directory] });
}

function validateWorkflow(directory: string): ValidationFailure[] {
    return validateCapabilities({
        root,
        capabilityPaths: [directory, "templates/skill/command-output-log", "templates/agent/repository-reviewer"],
    });
}

function hasRule(failures: ValidationFailure[], rule: string): boolean {
    return failures.some(failure => failure.rule === rule);
}


test("accepts all canonical examples and resolves their dependencies", () => {
    const failures = validateCapabilities({ root, capabilityPaths: examples });
    assert.deepEqual(failures, []);
});

test("reports malformed manifest JSON with an actionable path", () => {
    const failures = validateCapabilities({ root, capabilityPaths: [resolve(root, "tests/schemas/fixtures/invalid-json")] });
    assert.ok(hasRule(failures, "manifest-json"));
});

test("reports a missing declared reference", t => {
    const directory = fixture(t);
    const value = manifest(directory);
    value.references.push("references/missing.md");
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "missing-reference"));
});

test("rejects parent traversal in content paths", t => {
    const directory = fixture(t);
    const value = manifest(directory);
    value.references.push("../outside.md");
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "schema"));
});

test("rejects a symbolic link escaping the capability directory", t => {
    const directory = fixture(t);
    const outside = join(directory, "..", "outside.md");
    writeFileSync(outside, "outside");
    symlinkSync(outside, join(directory, "references", "outside.md"));
    const value = manifest(directory);
    value.references.push("references/outside.md");
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "symlink-escape"));
});

test("rejects a parent-directory symlink escaping the capability", t => {
    const directory = fixture(t);
    const outside = join(directory, "..", "outside-parent");
    mkdirSync(outside, { recursive: true });
    writeFileSync(join(outside, "external.md"), "outside");
    symlinkSync(outside, join(directory, "references/linked"), "dir");
    const value = manifest(directory);
    value.references.push("references/linked/external.md");
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "symlink-escape"));
});

test("rejects a nested parent symlink escaping the capability", t => {
    const directory = fixture(t);
    const outside = join(directory, "..", "outside-nested");
    mkdirSync(outside, { recursive: true });
    writeFileSync(join(outside, "external.md"), "outside");
    mkdirSync(join(directory, "references/nested"), { recursive: true });
    symlinkSync(outside, join(directory, "references/nested/linked"), "dir");
    const value = manifest(directory);
    value.references.push("references/nested/linked/external.md");
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "symlink-escape"));
});

test("accepts an internal relative symlink that remains contained", t => {
    const directory = fixture(t);
    writeFileSync(join(directory, "references/actual.md"), "internal");
    symlinkSync("actual.md", join(directory, "references/linked.md"));
    const value = manifest(directory);
    value.references.push("references/linked.md");
    writeManifest(directory, value);
    assert.deepEqual(validate(directory), []);
});

test("rejects a symlink cycle safely", t => {
    const directory = fixture(t);
    symlinkSync("cycle", join(directory, "references/cycle"));
    const value = manifest(directory);
    value.references.push("references/cycle");
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "symlink-error"));
});

test("requires the entrypoint and its required sections", t => {
    const directory = fixture(t);
    const path = join(directory, "SKILL.md");
    const text = readFileSync(path, "utf8");
    writeFileSync(path, text.replace("## Purpose\n", "## Different purpose\n"));
    assert.ok(hasRule(validate(directory), "required-sections"));
});

test("requires frontmatter name and description to match", t => {
    const directory = fixture(t);
    const path = join(directory, "SKILL.md");
    const text = readFileSync(path, "utf8");
    writeFileSync(path, text.replace("description: Use when running", "description: Do not use when running"));
    assert.ok(hasRule(validate(directory), "frontmatter-description"));
});

test("rejects Verified compatibility without execution evidence", t => {
    const directory = fixture(t);
    const value = manifest(directory);
    value.compatibility[0].status = "Verified";
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "schema"));
});

test("rejects Verified maturity without any Verified host", t => {
    const directory = fixture(t);
    const value = manifest(directory);
    value.maturity = "Verified";
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "maturity-verified"));
});

test("rejects duplicate capability IDs", t => {
    const first = fixture(t);
    const second = fixture(t);
    const failures = validateCapabilities({ root, capabilityPaths: [first, second] });
    assert.ok(hasRule(failures, "duplicate-id"));
});

test("rejects public distribution of excluded content", t => {
    const directory = fixture(t);
    const value = manifest(directory);
    value.provenance.redistribution = "Exclude from public distribution";
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "public-distribution"));
});

test("reports scripts omitted from the manifest", t => {
    const directory = fixture(t);
    mkdirSync(join(directory, "scripts"));
    writeFileSync(join(directory, "scripts", "helper.sh"), "#!/usr/bin/env bash\n");
    assert.ok(hasRule(validate(directory), "undeclared-script"));
});

test("reports a missing required dependency", t => {
    const directory = fixture(t, "templates/workflow/change-review");
    const value = manifest(directory);
    value.dependencies.capabilities[0].id = "weave.missing.capability";
    value.stages[0].capability.id = "weave.missing.capability";
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "missing-dependency"));
});

test("rejects an optional missing dependency without a fallback", t => {
    const directory = fixture(t);
    const value = manifest(directory);
    value.dependencies.capabilities.push({ id: "weave.missing.optional", version: "*", required: false });
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "optional-dependency-missing"));
});

test("rejects an invalid dependency version range", t => {
    const directory = fixture(t, "templates/workflow/change-review");
    const value = manifest(directory);
    value.dependencies.capabilities[0].version = "not-a-range";
    writeManifest(directory, value);
    assert.ok(hasRule(validateWorkflow(directory), "invalid-version-range"));
});

test("rejects a dependency version outside the declared range", t => {
    const directory = fixture(t, "templates/workflow/change-review");
    const value = manifest(directory);
    value.dependencies.capabilities[0].version = ">=2.0.0 <3.0.0";
    value.stages[0].capability.version = ">=2.0.0 <3.0.0";
    writeManifest(directory, value);
    assert.ok(hasRule(validateWorkflow(directory), "dependency-version"));
});

test("rejects a dependency cycle", t => {
    const first = fixture(t);
    const second = fixture(t);
    const a = manifest(first);
    const b = manifest(second);
    a.id = "weave.testing.alpha";
    b.id = "weave.testing.beta";
    a.dependencies.capabilities.push({ id: b.id, version: "*", required: true });
    b.dependencies.capabilities.push({ id: a.id, version: "*", required: true });
    writeManifest(first, a);
    writeManifest(second, b);
    const failures = validateCapabilities({ root, capabilityPaths: [first, second] });
    assert.ok(hasRule(failures, "dependency-cycle"));
});

test("rejects compatibility evidence that contradicts its host and result", t => {
    const directory = fixture(t);
    const value = manifest(directory);
    value.compatibility[0] = {
        host: "claude-code",
        status: "Verified",
        hostVersions: ["1.0.0"],
        adapterVersion: "1.0.0",
        evidence: [{
            type: "host-execution",
            hostVersion: "2.0.0",
            adapterVersion: "1.0.0",
            executedAt: "2026-12-11T00:00:00Z",
            scenarios: ["successful-command"],
            result: "failed",
            limitations: [],
        }],
    };
    writeManifest(directory, value);
    assert.ok(hasRule(validate(directory), "compatibility-evidence"));
});


test("rejects an external capability manifest symlink before reading it", t => {
    const directory = fixture(t);
    const external = join(directory, "..", "external-capability.json");
    cpSync(join(directory, "capability.json"), external);
    rmSync(join(directory, "capability.json"));
    symlinkSync(external, join(directory, "capability.json"));
    assert.ok(hasRule(validate(directory), "symlink-escape"));
});

test("accepts an internal capability manifest symlink", t => {
    const directory = fixture(t);
    cpSync(join(directory, "capability.json"), join(directory, "references/internal-capability.json"));
    rmSync(join(directory, "capability.json"));
    symlinkSync("references/internal-capability.json", join(directory, "capability.json"));
    assert.deepEqual(validate(directory), []);
});

test("rejects a manifest symlink through an external parent directory", t => {
    const directory = fixture(t);
    const external = join(directory, "..", "external-manifest-parent");
    mkdirSync(external, { recursive: true });
    cpSync(join(directory, "capability.json"), join(external, "capability.json"));
    symlinkSync(external, join(directory, "references/external-manifests"), "dir");
    rmSync(join(directory, "capability.json"));
    symlinkSync("references/external-manifests/capability.json", join(directory, "capability.json"));
    assert.ok(hasRule(validate(directory), "symlink-escape"));
});

test("rejects broken and cyclic manifest symlinks safely", t => {
    for (const scenario of ["broken", "cycle"]) {
        const directory = fixture(t);
        rmSync(join(directory, "capability.json"));
        symlinkSync(scenario === "broken" ? "missing.json" : "capability.json", join(directory, "capability.json"));
        assert.ok(hasRule(validate(directory), "symlink-error"), scenario);
    }
});


function dependencyVersionAccepted(t: TestContext, installed: string, range: string): boolean {
    const workflow = fixture(t, "templates/workflow/change-review");
    const target = fixture(t);
    const workflowManifest = manifest(workflow);
    workflowManifest.dependencies.capabilities[0].version = range;
    workflowManifest.stages[0].capability.version = range;
    writeManifest(workflow, workflowManifest);
    const targetManifest = manifest(target);
    targetManifest.version = installed;
    writeManifest(target, targetManifest);
    const failures = validateCapabilities({ root, capabilityPaths: [workflow, target, "templates/agent/repository-reviewer"] });
    return !hasRule(failures, "dependency-version") && !hasRule(failures, "invalid-version-range");
}

test("exact prerelease dependencies require the exact identifiers and stable precedence", t => {
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha", "1.0.0-beta"), false);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha", "1.0.0-alpha"), true);
    assert.equal(dependencyVersionAccepted(t, "1.0.0", "1.0.0-alpha"), false);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha", "1.0.0"), false);
    assert.equal(dependencyVersionAccepted(t, "1.0.0", "1.0.0"), true);
});

test("prerelease ranges obey ordering and standard prerelease admission", t => {
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha.1", "<1.0.0-alpha.2"), true);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha.10", ">1.0.0-alpha.2"), true);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha.2", ">1.0.0-alpha.10"), false);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-1", "<1.0.0-alpha"), true);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha", "<1.0.0-beta"), true);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha", "<1.0.0-alpha.1"), true);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-alpha", "<1.0.0"), false);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-beta", "^1.0.0-beta"), true);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-beta.2", "^1.0.0-beta.1"), true);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-beta", ">=1.0.0-alpha"), true);
});

test("stable-only ranges reject unrequested prereleases", t => {
    assert.equal(dependencyVersionAccepted(t, "1.0.0-beta", "^1.0.0"), false);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-beta", ">=1.0.0"), false);
    assert.equal(dependencyVersionAccepted(t, "1.1.0-beta", "^1.0.0"), false);
    assert.equal(dependencyVersionAccepted(t, "1.1.0-beta", ">=1.0.0"), false);
    assert.equal(dependencyVersionAccepted(t, "1.0.1-beta", "^1.0.0"), false);
    assert.equal(dependencyVersionAccepted(t, "1.0.0-beta", "*"), false);
    assert.equal(dependencyVersionAccepted(t, "1.1.0", "^1.0.0"), true);
    assert.equal(dependencyVersionAccepted(t, "1.1.0", ">=1.0.0"), true);
    assert.equal(dependencyVersionAccepted(t, "1.1.0", "*"), true);
});

test("caret dependency ranges preserve zero-major boundaries and stable releases", t => {
    assert.equal(dependencyVersionAccepted(t, "0.0.1", "^0.0.1"), true);
    assert.equal(dependencyVersionAccepted(t, "0.0.2", "^0.0.1"), false);
    assert.equal(dependencyVersionAccepted(t, "0.1.0", "^0.0.1"), false);
    assert.equal(dependencyVersionAccepted(t, "0.1.1", "^0.1.0"), true);
    assert.equal(dependencyVersionAccepted(t, "0.2.0", "^0.1.0"), false);
    assert.equal(dependencyVersionAccepted(t, "1.9.9", "^1.0.0"), true);
    assert.equal(dependencyVersionAccepted(t, "2.0.0", "^1.0.0"), false);
});

test("existing stable exact, tilde, and conjunction dependency behavior remains valid", t => {
    assert.equal(dependencyVersionAccepted(t, "1.2.5", "1.2.5"), true);
    assert.equal(dependencyVersionAccepted(t, "1.2.5", "~1.2.3"), true);
    assert.equal(dependencyVersionAccepted(t, "1.3.0", "~1.2.3"), false);
    assert.equal(dependencyVersionAccepted(t, "1.5.0", ">=1.0.0 <2.0.0"), true);
    assert.equal(dependencyVersionAccepted(t, "2.0.0", ">=1.0.0 <2.0.0"), false);
});
