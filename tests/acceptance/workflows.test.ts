import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";

const root = resolve(import.meta.dirname, "../../../../..");

test("workflow recovery metadata matches the implemented manual-only behavior", () => {
    const registry = JSON.parse(readFileSync(resolve(root, "registry.json"), "utf8")) as { capabilities: { kind: string; path: string; id: string }[] };
    const workflows = registry.capabilities.filter(item => item.kind === "workflow");
    assert.equal(workflows.length, 11);
    for (const workflow of workflows) {
        const manifest = JSON.parse(readFileSync(resolve(root, workflow.path, "capability.json"), "utf8"));
        assert.equal(manifest.recovery.strategy, "manual-recovery-only", workflow.id);
        assert.ok(manifest.recovery.rules.some((rule: string) => /refuses existing artifacts/i.test(rule)), workflow.id);
        assert.ok(manifest.recovery.rules.every((rule: string) => !/^Resume at/i.test(rule)), workflow.id);
        const text = readFileSync(resolve(root, workflow.path, "WORKFLOW.md"), "utf8");
        assert.ok(!/Resume from durable artifacts/i.test(text), workflow.id);
        assert.match(text, /manual recovery/i);
        const diagram = text.match(/```mermaid\n([\s\S]*?)```/);
        assert.ok(diagram, `${workflow.id} has a Mermaid diagram`);
        assert.equal((text.match(/```mermaid/g) ?? []).length, 1, workflow.id);
        assert.match(diagram[1], /flowchart LR/);
        let previous = "input";
        for (const [index, stage] of manifest.stages.entries()) {
            const node = `stage_${index}_${stage.id.replaceAll("-", "_")}`;
            assert.ok(diagram[1].includes(`${previous} --> ${node}`), `${workflow.id} stage ${stage.id}`);
            if (stage.type === "approval") assert.ok(diagram[1].includes(`${node}{"${stage.id}"}`), `${workflow.id} approval label syntax`);
            previous = node;
        }
        assert.match(diagram[1], /Rejected or not signed off/);
    }
});
