import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "../../../../..");
const validator = resolve(root, "industry-packs/scripts/validate-packs.py");

function validate(extra: string[] = []) {
    return spawnSync("python3", [validator, ...extra], { encoding: "utf8" });
}

test("Telecom and Enterprise IT packs satisfy the shared knowledge-pack contract", () => {
    const result = validate(["--pack", "telecom", "--pack", "enterprise-it"]);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.packsValidated, 2);
    assert.equal(report.complianceCertified, false);
    for (const id of ["telecom", "enterprise-it"]) {
        const manifest = JSON.parse(readFileSync(resolve(root, `industry-packs/${id}/pack.json`), "utf8"));
        assert.equal(manifest.kind, "industry-pack");
        assert.equal(manifest.implementationSkills.length, 0);
        assert.ok(manifest.dependencies.every((item: { id: string }) => item.id.startsWith("weave.")));
    }
});

test("packs contain glossary, processes, architectures, discovery, evaluation, and regulatory context", () => {
    for (const id of ["telecom", "enterprise-it"]) {
        const directory = resolve(root, `industry-packs/${id}`);
        const manifest = JSON.parse(readFileSync(resolve(directory, "pack.json"), "utf8"));
        for (const reference of manifest.references) {
            assert.ok(readFileSync(resolve(directory, reference), "utf8").length > 40, `${id}/${reference}`);
        }
        const evaluation = JSON.parse(readFileSync(resolve(directory, "evaluation-datasets/cases.json"), "utf8"));
        assert.ok(evaluation.cases.length >= 2);
        assert.equal(evaluation.synthetic, true);
        assert.ok(evaluation.cases.every((item: { expected: unknown }) => item.expected));
    }
});

test("industry validator rejects broken references and compliance-certification claims", () => {
    const result = validate(["--self-test-invalid"]);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.invalidPackRejected, true);
});

test("remaining industry packs follow the validated framework with jurisdiction review gates", () => {
    const result = validate();
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.packsValidated, 6);
    for (const id of ["financial-services", "healthcare"]) {
        const manifest = JSON.parse(readFileSync(resolve(root, `industry-packs/${id}/pack.json`), "utf8"));
        assert.equal(manifest.regulatory.jurisdictionReviewRequired, true);
        assert.equal(manifest.regulatory.humanDecisionGateRequired, true);
        assert.equal(manifest.regulatory.legalAdvice, false);
    }
});
