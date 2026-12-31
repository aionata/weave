import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve, join } from "node:path";
import { readFileSync } from "node:fs";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const domains: Record<string, string> = {
    "git-pr-diff": "git", "clean-changed-files": "testing", "incremental-development": "testing", "test-output-to-logfile": "testing", "fix-test-contexts": "testing",
    "find-usage": "design", "design-patterns": "design", "refactor": "design", "review-design-doc": "design", "context-audit": "context", "dockerfile-guidelines": "platform", "python-lint-fix": "quality",
    "git-commit": "git", "create-mr": "git", "fix-mr": "git", "organize-commits": "git", "review-for-regressions": "review", "review-your-work": "review", "generate-tests": "testing", "qa-plan": "quality", "snyk-js": "quality",
    "tdd-failing-test": "testing", "tdd-make-it-pass": "testing", "tdd-refactor": "testing",
};

test("validates all retained Core capabilities without external audit records", () => {
    const names = Object.keys(domains);
    const capabilityPaths = [
        ...names.map(name => `core/skills/${domains[name]}/${name}`),
        "core/integrations/github",
        "core/integrations/gitlab",
        "core/integrations/snyk",
    ];
    assert.equal(names.length, 24);
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
});

test("retains neutral owner-cleared provenance and host-neutral canonical instructions", () => {
    for (const [name, domain] of Object.entries(domains)) {
        const directory = resolve(root, "core/skills", domain, name);
        const manifest = JSON.parse(readFileSync(join(directory, "capability.json"), "utf8"));
        assert.equal(manifest.provenance.origin, "WEAVE-original");
        assert.deepEqual(manifest.provenance.sourceIds, []);
        assert.deepEqual(manifest.provenance.sourcePaths, []);
        assert.equal(manifest.maturity, "Verified");
        assert.deepEqual(manifest.compatibility.map((item: { status: string }) => item.status), ["Verified", "Untested", "Verified"]);
        const body = readFileSync(join(directory, "SKILL.md"), "utf8");
        for (const pattern of ["${CLAUDE_PLUGIN_ROOT}", "${CLAUDE_SKILL_DIR}", "!`", "allowed-tools:", "AskUserQuestion", "ToolSearch", "mcp__", "~/.claude"]) {
            assert.equal(body.includes(pattern), false, `${name} retains ${pattern}`);
        }
    }
});
