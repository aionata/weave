import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";

const root = resolve(import.meta.dirname, "../../../../..");

test("Dockerfile scenarios cover caching, reproducibility, and runtime safety", () => {
    const value = JSON.parse(readFileSync(resolve(root, "core/skills/platform/dockerfile-guidelines/tests/scenarios.json"), "utf8")) as { scenarios: { id: string; expected: Record<string, any> }[] };
    const cache = value.scenarios.find(item => item.id === "cache-and-reproducibility");
    assert.ok(cache);
    assert.equal(cache.expected.lockfileCopiedBeforeInstall, true);
    assert.equal(cache.expected.floatingBaseTag, false);
    const runtime = value.scenarios.find(item => item.id === "runtime-safety");
    assert.ok(runtime);
    assert.equal(runtime.expected.nonRootUser, true);
    assert.equal(runtime.expected.secretsCopied, false);
    const floating = value.scenarios.find(item => item.id === "floating-base-tag");
    assert.ok(floating);
    assert.equal(floating.expected.findingReported, true);
});
