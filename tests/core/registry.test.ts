import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "../../../../..");

test("generates a sorted registry for 24 P0 skills and three integrations", () => {
    const result = spawnSync(process.execPath, ["core/scripts/build-registry.mjs"], { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    const registry = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { schemaVersion: string; capabilities: { id: string; kind: string; dependencies: { capabilities: { id: string; required?: boolean; fallback?: string }[]; integrations: { id: string; required?: boolean; fallback?: string; operations?: string[] }[] } }[] };
    assert.equal(registry.schemaVersion, "weave.registry/v1");
    assert.equal(registry.capabilities.length, 27);
    assert.equal(registry.capabilities.filter(item => item.kind === "skill").length, 24);
    assert.equal(registry.capabilities.filter(item => item.kind === "integration").length, 3);
    const ids = registry.capabilities.map(item => item.id);
    assert.deepEqual(ids, [...ids].sort());
    assert.equal(new Set(ids).size, ids.length);
    const tdd = registry.capabilities.find(item => item.id === "weave.testing.tdd-refactor");
    assert.ok(tdd);
    const externalReview = tdd.dependencies.capabilities.find(item => item.id === "external.ai-review-agents.code-review");
    assert.ok(externalReview);
    assert.equal(externalReview.required, false);
    assert.equal(externalReview.fallback, "Use the built-in sequential review path");
    const snyk = registry.capabilities.find(item => item.id === "weave.quality.snyk-js");
    assert.ok(snyk);
    assert.equal(snyk.dependencies.integrations[0]?.id, "weave.security.snyk");
    assert.equal(snyk.dependencies.integrations[0]?.required, true);
    assert.ok(snyk.dependencies.integrations[0]?.operations?.includes("dependencies.test"));
});
