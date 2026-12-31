import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { test, type TestContext } from "node:test";
import { spawnSync } from "node:child_process";
import { generateContext } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/context.mjs";
import { renderOntologyHtml } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/html.mjs";
import { extendOntology, compareOntologies } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/lifecycle.mjs";
import { normalizeScope } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/model.mjs";
import { serializeOntology } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/serialize.mjs";
import { validateOntology } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/validation.mjs";
import { resolveChromium, resolveRuntime } from "../../forge/workflows/automation-test/scripts/lib/runtime.mjs";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const require = createRequire(resolve(root, "packages/validator/package.json"));
const Ajv2020 = require("ajv/dist/2020.js");
const schema = JSON.parse(readFileSync(resolve(root, "schemas/ontology.schema.json"), "utf8"));
const validateSchema = new Ajv2020({ allErrors: true, strict: true }).compile(schema);

function scope() {
    return {
        schemaVersion: "weave.ontology/v1",
        id: "healthcare",
        title: "Healthcare",
        version: "1.0.0",
        concepts: [
            { id: "patient", name: "Patient", type: "Actor", definition: "Person receiving care", provenance: [{ source: "synthetic", status: "accepted" }] },
            { id: "clinical-operations", name: "Clinical Operations", type: "Domain", definition: "Care delivery functions", provenance: [{ source: "synthetic", status: "accepted" }] },
            { id: "patient-experience", name: "Patient Experience Improvement", type: "Initiative", definition: "Improve patient experience", provenance: [{ source: "synthetic", status: "proposed" }] },
        ],
        relationships: [
            { id: "patient-experience-parent", source: "patient-experience", target: "clinical-operations", type: "initiativeOf" },
            { id: "patient-clinical-operations", source: "patient", target: "clinical-operations", type: "relatedTo" },
        ],
        hierarchy: [],
        provenance: [],
        assumptions: [],
        unknowns: [],
        changeLog: [],
    };
}

function concept(id: string, type: string) {
    return { id, name: id, type, definition: id, provenance: [{ source: "synthetic", status: "accepted" }] };
}

function ontology(concepts: ReturnType<typeof concept>[], relationships: Record<string, unknown>[] = [], hierarchy: Record<string, unknown>[] = []) {
    return normalizeScope({
        schemaVersion: "weave.ontology/v1",
        id: "x",
        title: "X",
        version: "1.0.0",
        concepts,
        relationships,
        hierarchy,
        provenance: [],
        assumptions: [],
        unknowns: [],
        changeLog: [],
    });
}

test("normalizes industry/domain/initiative hierarchies without duplication", () => {
    const model = normalizeScope(scope());
    assert.equal(model.concepts.length, 3);
    assert.equal(model.relationships[0].cardinality, "many-to-one");
    assert.deepEqual(validateOntology(model), []);
});

test("rejects cycles, duplicate concepts, and missing provenance", () => {
    const model = normalizeScope({ schemaVersion: "weave.ontology/v1", id: "x", title: "X", version: "1.0.0", concepts: [
        { id: "a", name: "A", type: "Domain", definition: "A", provenance: [] },
        { id: "a", name: "A2", type: "Domain", definition: "B", provenance: [] },
        { id: "b", name: "B", type: "Initiative", definition: "B", provenance: [] },
    ], relationships: [{ id: "r", source: "a", target: "b", type: "parent" }, { id: "s", source: "b", target: "a", type: "parent" }], hierarchy: [], provenance: [], assumptions: [], unknowns: [], changeLog: [] });
    assert.ok(validateOntology(model).some((error: string) => error.includes("duplicate")));
    assert.ok(validateOntology(model).some((error: string) => error.includes("cycle")));
    assert.ok(validateOntology(model).some((error: string) => error.includes("provenance")));
});

test("reports invalid source and target endpoints with relationship IDs", () => {
    const model = ontology([concept("actor", "Actor"), concept("process", "Process")], [
        { id: "bad-source", source: "missing-source", target: "process", type: "relatedTo" },
        { id: "bad-target", source: "actor", target: "missing-target", type: "relatedTo" },
    ]);
    assert.deepEqual(validateOntology(model), [
        "missing relationship source: missing-source for bad-source",
        "missing relationship target: missing-target for bad-target",
    ]);
});

test("accepts valid source and target types for every supported predicate", () => {
    const concepts = [
        concept("industry", "Industry"),
        concept("industry-two", "Industry"),
        concept("domain", "Domain"),
        concept("subdomain", "Subdomain"),
        concept("initiative", "Initiative"),
        concept("actor", "Actor"),
        concept("process", "Process"),
        concept("entity", "Entity"),
        concept("attribute", "Attribute"),
        concept("event", "Event"),
        concept("resource", "Resource"),
        concept("rule", "Rule"),
        concept("constraint", "Constraint"),
        concept("kpi", "KPI"),
    ];
    const model = ontology(concepts, [
        { id: "domain-parent", source: "domain", target: "industry", type: "parent" },
        { id: "industry-parent", source: "industry-two", target: "industry", type: "parent" },
        { id: "initiative-parent", source: "initiative", target: "domain", type: "initiativeOf" },
        { id: "subdomain-parent", source: "subdomain", target: "domain", type: "subdomainOf" },
        { id: "related", source: "entity", target: "actor", type: "relatedTo" },
        { id: "dependency", source: "initiative", target: "resource", type: "dependsOn" },
        { id: "performance", source: "actor", target: "process", type: "performs" },
        { id: "ownership", source: "actor", target: "resource", type: "owns" },
        { id: "trigger", source: "event", target: "process", type: "triggers" },
        { id: "measurement", source: "kpi", target: "process", type: "measures" },
        { id: "constraint", source: "rule", target: "entity", type: "constrains" },
        { id: "attribute-link", source: "attribute", target: "entity", type: "relatedTo" },
        { id: "constraint-link", source: "constraint", target: "process", type: "constrains" },
    ]);
    assert.deepEqual(validateOntology(model), []);
});

test("rejects invalid predicate directions with actionable diagnostics", () => {
    const concepts = [
        concept("industry", "Industry"), concept("domain", "Domain"), concept("subdomain", "Subdomain"),
        concept("initiative", "Initiative"), concept("actor", "Actor"), concept("process", "Process"),
        concept("entity", "Entity"), concept("event", "Event"), concept("resource", "Resource"),
        concept("rule", "Rule"), concept("kpi", "KPI"),
    ];
    const cases = [
        { id: "bad-parent", source: "actor", target: "industry", type: "parent", sourceType: "Actor", targetType: "Industry" },
        { id: "bad-initiative", source: "domain", target: "industry", type: "initiativeOf", sourceType: "Domain", targetType: "Industry" },
        { id: "bad-subdomain", source: "domain", target: "industry", type: "subdomainOf", sourceType: "Domain", targetType: "Industry" },
        { id: "bad-performance", source: "process", target: "actor", type: "performs", sourceType: "Process", targetType: "Actor" },
        { id: "bad-ownership", source: "actor", target: "entity", type: "owns", sourceType: "Actor", targetType: "Entity" },
        { id: "bad-trigger", source: "process", target: "event", type: "triggers", sourceType: "Process", targetType: "Event" },
        { id: "bad-measurement", source: "kpi", target: "entity", type: "measures", sourceType: "KPI", targetType: "Entity" },
        { id: "bad-constraint", source: "rule", target: "resource", type: "constrains", sourceType: "Rule", targetType: "Resource" },
    ];
    for (const item of cases) {
        const model = ontology(concepts, [item]);
        assert.ok(validateOntology(model).includes(`invalid relationship direction: ${item.id} (${item.sourceType} ${item.type} ${item.targetType})`), item.id);
    }
});

test("rejects malformed provenance entries with concept IDs and indexes", () => {
    const model = ontology([concept("domain", "Domain")]);
    model.concepts[0].provenance = [
        null,
        { source: " ", status: "accepted" },
        { source: "synthetic", status: "unknown" },
    ];
    model.provenance = [null];
    assert.deepEqual(validateOntology(model), [
        "invalid provenance entry: domain[0]",
        "missing provenance source: domain[1]",
        "invalid provenance status: domain[2]",
        "invalid provenance entry: x[0]",
    ]);
    assert.equal(validateSchema(model), false);
});

test("detects cycles through Industry parent relationships", () => {
    const model = ontology([concept("industry-a", "Industry"), concept("industry-b", "Industry")], [
        { id: "a-parent", source: "industry-a", target: "industry-b", type: "parent" },
        { id: "b-parent", source: "industry-b", target: "industry-a", type: "parent" },
    ]);
    assert.deepEqual(validateOntology(model), ["hierarchy cycle at industry-a"]);
});

test("enforces zero, one, and multiple parent rules while allowing Domain roots", () => {
    assert.deepEqual(validateOntology(ontology([concept("domain", "Domain")])), []);
    assert.deepEqual(validateOntology(ontology([concept("subdomain", "Subdomain")])), ["expected one parent for subdomain"]);
    assert.deepEqual(validateOntology(ontology([
        concept("domain", "Domain"), concept("subdomain", "Subdomain"),
    ], [{ id: "subdomain-parent", source: "subdomain", target: "domain", type: "subdomainOf" }])), []);
    assert.deepEqual(validateOntology(ontology([
        concept("domain", "Domain"), concept("industry-a", "Industry"), concept("industry-b", "Industry"),
    ], [
        { id: "parent-a", source: "domain", target: "industry-a", type: "parent" },
        { id: "parent-b", source: "domain", target: "industry-b", type: "parent" },
    ])), ["expected at most one parent for domain"]);
});

test("rejects duplicate relationship IDs", () => {
    const model = ontology([concept("actor", "Actor"), concept("process", "Process")], [
        { id: "duplicate", source: "actor", target: "process", type: "performs" },
        { id: "duplicate", source: "actor", target: "process", type: "performs" },
    ]);
    assert.deepEqual(validateOntology(model), ["duplicate relationship id: duplicate"]);
});

test("rejects invalid relationship cardinality semantically and in schema", () => {
    const model = ontology([concept("actor", "Actor"), concept("process", "Process")], [
        { id: "performance", source: "actor", target: "process", type: "performs", cardinality: "many" },
    ]);
    assert.deepEqual(validateOntology(model), ["invalid cardinality: performance"]);
    assert.equal(validateSchema(model), false);
});

test("requires hierarchy and validates hierarchy item structure and references", () => {
    const { hierarchy, ...missingHierarchy } = scope();
    assert.equal(validateSchema(missingHierarchy), false);
    assert.equal(validateSchema({ ...scope(), hierarchy: [{ parent: "clinical-operations" }] }), false);
    const valid = ontology([concept("industry", "Industry"), concept("domain", "Domain")], [], [{ parent: "industry", child: "domain" }]);
    assert.equal(validateSchema(valid), true, JSON.stringify(validateSchema.errors));
    assert.deepEqual(validateOntology(valid), []);
    const missingParent = ontology([concept("domain", "Domain")], [], [{ parent: "missing", child: "domain" }]);
    assert.deepEqual(validateOntology(missingParent), ["missing hierarchy parent: missing at index 0"]);
});

test("detects hierarchy cycles declared by hierarchy entries", () => {
    const model = ontology([concept("industry-a", "Industry"), concept("industry-b", "Industry")], [], [
        { parent: "industry-b", child: "industry-a" },
        { parent: "industry-a", child: "industry-b" },
    ]);
    assert.deepEqual(validateOntology(model), ["hierarchy cycle at industry-a"]);
});

test("counts validated hierarchy-only parents when enforcing required parents", () => {
    const model = ontology([concept("domain", "Domain"), concept("subdomain", "Subdomain")], [], [
        { parent: "domain", child: "subdomain" },
    ]);
    assert.deepEqual(validateOntology(model), []);
});

test("counts relationship and hierarchy parents together", () => {
    const model = ontology([
        concept("domain", "Domain"), concept("industry-a", "Industry"), concept("industry-b", "Industry"),
    ], [{ id: "parent-a", source: "domain", target: "industry-a", type: "parent" }], [
        { parent: "industry-b", child: "domain" },
    ]);
    assert.deepEqual(validateOntology(model), ["expected at most one parent for domain"]);
});

test("applies generic parent direction rules to hierarchy entries with index diagnostics", () => {
    const concepts = [concept("industry", "Industry"), concept("domain", "Domain"), concept("actor", "Actor")];
    const connections = [{ id: "actor-link", source: "actor", target: "industry", type: "relatedTo" }];
    assert.deepEqual(validateOntology(ontology(concepts, connections, [{ parent: "industry", child: "domain" }])), []);
    const cases = [
        { entry: { parent: "domain", child: "industry" }, diagnostic: "invalid hierarchy direction at index 0 (Industry parent Domain)" },
        { entry: { parent: "industry", child: "actor" }, diagnostic: "invalid hierarchy direction at index 0 (Actor parent Industry)" },
        { entry: { parent: "actor", child: "domain" }, diagnostic: "invalid hierarchy direction at index 0 (Domain parent Actor)" },
    ];
    for (const item of cases) assert.ok(validateOntology(ontology(concepts, connections, [item.entry])).includes(item.diagnostic), item.diagnostic);
});

test("handles inherited property names safely at both direction-rule levels", () => {
    const inheritedSource = ontology([concept("source", "constructor"), concept("target", "Industry")], [
        { id: "bad-parent", source: "source", target: "target", type: "parent" },
    ]);
    assert.deepEqual(validateOntology(inheritedSource), [
        "invalid concept type: constructor",
        "invalid relationship direction: bad-parent (constructor parent Industry)",
    ]);
    const inheritedPredicate = ontology([concept("actor", "Actor"), concept("process", "Process")], [
        { id: "bad-predicate", source: "actor", target: "process", type: "constructor" },
    ]);
    assert.deepEqual(validateOntology(inheritedPredicate), ["unsupported relationship type: constructor"]);
});

test("schema accepts normalized ontologies and rejects incomplete records", () => {
    assert.equal(validateSchema(normalizeScope(scope())), true, JSON.stringify(validateSchema.errors));
    assert.equal(validateSchema({ ...scope(), unexpected: true }), false);
    const missingProvenance = scope();
    missingProvenance.concepts[0].provenance = [];
    assert.equal(validateSchema(missingProvenance), false);
    const incompleteRelationship = { ...scope(), relationships: [{ id: "invalid", source: "patient", target: "clinical-operations" }] };
    assert.equal(validateSchema(incompleteRelationship), false);
});

test("extends an existing domain into an initiative and reports parent impact", () => {
    const base = ontology([concept("claims-assessment", "Domain")]);
    const extensionProvenance = [{ source: "initiative-brief", status: "proposed" }];
    const conceptProvenance = [{ source: "user", status: "accepted" }];
    const after = extendOntology(base, {
        version: "1.1.0",
        concepts: [{ id: "fraud-detection", name: "Fraud Detection", type: "Initiative", definition: "Detect fraud", provenance: conceptProvenance }],
        relationships: [{ id: "fraud-parent", source: "fraud-detection", target: "claims-assessment", type: "initiativeOf" }],
        provenance: extensionProvenance,
    });
    assert.equal(after.version, "1.1.0");
    assert.equal(after.concepts.length, 1);
    assert.equal(after.concepts.some((item: { id: string }) => item.id === "claims-assessment"), false);
    assert.equal(after.relationships[0].cardinality, "many-to-one");
    assert.deepEqual(after.concepts[0].attributes, {});
    assert.deepEqual(after.concepts[0].provenance, conceptProvenance);
    assert.deepEqual(after.parentOntologies, [{ id: "x", version: "1.0.0", concepts: [{ id: "claims-assessment", type: "Domain" }] }]);
    assert.deepEqual(after.supersedes, [{ id: "x", version: "1.0.0" }]);
    assert.deepEqual(after.provenance, extensionProvenance);
    assert.deepEqual(after.changeLog, [{ action: "extension", concepts: ["fraud-detection"], provenance: extensionProvenance }]);
    assert.deepEqual(validateOntology(after), []);
    assert.equal(validateSchema(after), true, JSON.stringify(validateSchema.errors));
    const comparison = compareOntologies(base, after);
    assert.deepEqual(comparison.addedConcepts.map((item: { id: string }) => item.id), ["fraud-detection"]);
    assert.deepEqual(comparison.removedConcepts, []);
    assert.deepEqual(comparison.parentImpacts, [{ initiativeId: "fraud-detection", parentId: "claims-assessment", change: "review-required" }]);
});

test("rejects duplicate extension concept IDs", () => {
    const base = ontology([concept("claims-assessment", "Domain")]);
    assert.throws(() => extendOntology(base, {
        version: "1.1.0",
        concepts: [concept("fraud-detection", "Initiative"), concept("fraud-detection", "Initiative")],
        relationships: [],
    }), /Duplicate extension concept id: fraud-detection/);
});

test("rejects extension concepts that conflict with base definitions", () => {
    const base = ontology([concept("claims-assessment", "Domain")]);
    assert.throws(() => extendOntology(base, {
        version: "1.1.0",
        concepts: [{ ...concept("claims-assessment", "Domain"), definition: "A conflicting definition" }],
        relationships: [],
    }), /Conflicting extension concept id: claims-assessment/);
    assert.equal(base.concepts[0].definition, "claims-assessment");
});

test("preserves the base ontology when extending it", () => {
    const base = ontology([concept("claims-assessment", "Domain")]);
    const snapshot = structuredClone(base);
    const after = extendOntology(base, { version: "1.1.0", concepts: [concept("fraud-detection", "Initiative")], relationships: [] });
    assert.deepEqual(base, snapshot);
    assert.notStrictEqual(after, base);
    assert.notStrictEqual(after.concepts, base.concepts);
    assert.notStrictEqual(after.relationships, base.relationships);
    assert.notStrictEqual(after.changeLog, base.changeLog);
});

test("compares concept and relationship additions, removals, and changes", () => {
    const before = ontology([
        concept("domain", "Domain"),
        concept("obsolete", "Actor"),
        concept("process", "Process"),
        { ...concept("entity", "Entity"), definition: "Before" },
    ], [
        { id: "removed", source: "obsolete", target: "process", type: "performs" },
        { id: "kept", source: "entity", target: "domain", type: "relatedTo" },
    ]);
    const after = normalizeScope({
        ...before,
        concepts: [
            before.concepts[0],
            before.concepts[2],
            { ...before.concepts[3], definition: "After" },
            concept("new-actor", "Actor"),
        ],
        relationships: [
            before.relationships[1],
            { id: "added", source: "new-actor", target: "process", type: "performs" },
        ],
    });
    const comparison = compareOntologies(before, after);
    assert.deepEqual(comparison.addedConcepts.map((item: { id: string }) => item.id), ["new-actor"]);
    assert.deepEqual(comparison.removedConcepts.map((item: { id: string }) => item.id), ["obsolete"]);
    assert.deepEqual(comparison.changedConcepts.map((item: { id: string }) => item.id), ["entity"]);
    assert.deepEqual(comparison.addedRelationships.map((item: { id: string }) => item.id), ["added"]);
    assert.deepEqual(comparison.removedRelationships.map((item: { id: string }) => item.id), ["removed"]);
    assert.deepEqual(comparison.parentImpacts, []);
});

test("reports no parent impacts for identical models", () => {
    const model = ontology([
        concept("industry", "Industry"),
        concept("domain", "Domain"),
        concept("initiative", "Initiative"),
    ], [
        { id: "initiative-parent", source: "initiative", target: "domain", type: "initiativeOf" },
    ], [
        { parent: "industry", child: "domain" },
    ]);
    assert.deepEqual(compareOntologies(model, structuredClone(model)).parentImpacts, []);
});

test("reports removed parents using the old endpoint", () => {
    const before = ontology([
        concept("domain", "Domain"),
        concept("initiative", "Initiative"),
    ], [
        { id: "initiative-parent", source: "initiative", target: "domain", type: "initiativeOf" },
    ]);
    const after = normalizeScope({ ...before, relationships: [] });
    assert.deepEqual(compareOntologies(before, after).parentImpacts, [
        { initiativeId: "initiative", parentId: "domain", change: "review-required" },
    ]);
});

test("reports changed parent targets without reporting unchanged parents", () => {
    const before = ontology([
        concept("domain-a", "Domain"),
        concept("domain-b", "Domain"),
        concept("initiative-a", "Initiative"),
        concept("initiative-b", "Initiative"),
    ], [
        { id: "parent-a", source: "initiative-a", target: "domain-a", type: "initiativeOf" },
        { id: "parent-b", source: "initiative-b", target: "domain-b", type: "initiativeOf" },
    ]);
    const after = normalizeScope({
        ...before,
        relationships: [
            { ...before.relationships[0], target: "domain-b" },
            before.relationships[1],
        ],
    });
    assert.deepEqual(compareOntologies(before, after).parentImpacts, [
        { initiativeId: "initiative-a", parentId: "domain-b", change: "review-required" },
    ]);
});

test("reports hierarchy-only parent additions and removals", () => {
    const concepts = [concept("industry-a", "Industry"), concept("industry-b", "Industry"), concept("domain", "Domain")];
    const before = ontology(concepts);
    const after = ontology(concepts, [], [{ parent: "industry-b", child: "domain" }]);
    assert.deepEqual(compareOntologies(before, after).parentImpacts, [
        { initiativeId: "domain", parentId: "industry-b", change: "review-required" },
    ]);
    assert.deepEqual(compareOntologies(after, before).parentImpacts, [
        { initiativeId: "domain", parentId: "industry-b", change: "review-required" },
    ]);
});

test("rejects missing, duplicate, and conflicting extension relationship IDs without changing the base", () => {
    const base = ontology([
        concept("domain", "Domain"),
        concept("actor", "Actor"),
    ], [
        { id: "existing-link", source: "actor", target: "domain", type: "relatedTo" },
    ]);
    const snapshot = structuredClone(base);
    const extensionConcepts = [concept("initiative", "Initiative")];
    assert.throws(() => extendOntology(base, {
        version: "1.1.0",
        concepts: extensionConcepts,
        relationships: [{ source: "initiative", target: "domain", type: "initiativeOf" }],
    }), /Invalid extension relationship/);
    assert.throws(() => extendOntology(base, {
        version: "1.1.0",
        concepts: extensionConcepts,
        relationships: [
            { id: "duplicate-link", source: "initiative", target: "domain", type: "initiativeOf" },
            { id: "duplicate-link", source: "initiative", target: "domain", type: "initiativeOf" },
        ],
    }), /Duplicate extension relationship id: duplicate-link/);
    assert.throws(() => extendOntology(base, {
        version: "1.1.0",
        concepts: extensionConcepts,
        relationships: [{ id: "existing-link", source: "initiative", target: "domain", type: "initiativeOf" }],
    }), /Conflicting extension relationship id: existing-link/);
    assert.deepEqual(base, snapshot);
});

test("ignores concept attribute key order but reports real attribute changes", () => {
    const before = ontology([Object.assign(concept("entity", "Entity"), {
        attributes: { first: 1, second: { nested: true } },
    })]);
    const reordered = ontology([Object.assign(concept("entity", "Entity"), {
        attributes: { second: { nested: true }, first: 1 },
    })]);
    assert.deepEqual(compareOntologies(before, reordered).changedConcepts, []);
    const changed = ontology([Object.assign(concept("entity", "Entity"), {
        attributes: { first: 2, second: { nested: true } },
    })]);
    assert.deepEqual(compareOntologies(before, changed).changedConcepts.map((item: { id: string }) => item.id), ["entity"]);
});


test("exports all formats from the canonical model", () => {
    const model = normalizeScope({
        ...scope(),
        assumptions: ["Patients use digital channels"],
        unknowns: ["Which channels are preferred?"],
    });
    const output = serializeOntology(model);
    const jsonld = JSON.parse(output.jsonld);
    assert.equal(jsonld["@id"], "urn:weave:healthcare");
    assert.deepEqual(jsonld["@graph"].map((item: { id: string }) => item.id), [
        "urn:weave:healthcare:clinical-operations",
        "urn:weave:healthcare:patient",
        "urn:weave:healthcare:patient-experience",
    ]);
    const initiative = jsonld["@graph"].find((item: { id: string }) => item.id === "urn:weave:healthcare:patient-experience");
    assert.equal(initiative["@type"], "weave:Initiative");
    assert.equal(initiative.name, "Patient Experience Improvement");
    assert.equal(initiative.definition, "Improve patient experience");
    assert.equal(initiative.provenance[0].status, "proposed");
    assert.equal(initiative.relationships[0].target, "urn:weave:healthcare:clinical-operations");
    assert.match(output.turtle, /<urn:weave:healthcare:patient> a weave:Concept, weave:Patient,/);
    assert.match(output.turtle, /<urn:weave:healthcare:patient-experience> weave:initiativeOf <urn:weave:healthcare:clinical-operations>/);
    assert.match(output.shacl, /sh:NodeShape/);
    assert.match(output.shacl, /sh:path weave:name/);
    assert.match(output.shacl, /sh:path weave:definition/);
    assert.match(output.shacl, /sh:path weave:provenance/);
    assert.match(output.shacl, /sh:targetClass weave:Initiative/);
    assert.match(output.shacl, /sh:class weave:Domain/);
    assert.match(output.shacl, /weave:HierarchyCycleConstraint/);
    assert.match(output.shacl, /sh:sparql/);
    assert.match(output.graphml, /<graphml/);
    assert.match(output.graphml, /<node id="patient">/);
    assert.match(output.graphml, /<edge id="patient-experience-parent" source="patient-experience" target="clinical-operations">/);
    assert.match(output.mermaid, /graph TD/);
    assert.match(output.mermaid, /Patient Experience Improvement/);
    assert.match(output.mermaid, /initiativeOf/);
    assert.match(output.markdown, /## Facts/);
    assert.match(output.markdown, /## Proposed concepts/);
    assert.match(output.markdown, /Patient Experience Improvement/);
    assert.match(output.markdown, /Patients use digital channels/);
    assert.match(output.markdown, /Which channels are preferred\?/);
    assert.match(output.markdown, /\[synthetic\]\(synthetic\)/);
    assert.match(output.markdown, /## Validation status\n\nStatus: valid/);
});

test("serializes deterministically by ID and escapes JSON, XML, Turtle, and Mermaid values", () => {
    const model = normalizeScope({
        ...scope(),
        id: "escaping",
        concepts: [
            { id: "z", name: "Zed", type: "Domain", definition: "Last", provenance: [{ source: "z-source", status: "accepted" }] },
            { id: "a", name: "A & < > \" ' [test]", type: "Actor", definition: "Line 1\n\"Line 2\"", provenance: [{ source: "https://example.test/a?x=1&y=2", status: "proposed" }] },
        ],
        relationships: [
            { id: "z-link", source: "z", target: "a", type: "relatedTo" },
            { id: "a-link", source: "a", target: "z", type: "relatedTo" },
        ],
    });
    model.concepts[1].id = "a&\"<";
    model.relationships[0].target = "a&\"<";
    model.relationships[1].id = "r&\"<";
    model.relationships[1].source = "a&\"<";
    const output = serializeOntology(model);
    const reversed = serializeOntology({
        ...model,
        concepts: [...model.concepts].reverse(),
        relationships: [...model.relationships].reverse(),
    });
    assert.deepEqual(output, reversed);
    assert.equal(JSON.parse(output.jsonld)["@graph"].find((item: { id: string }) => item.id === "urn:weave:escaping:a&\"<").name, "A & < > \" ' [test]");
    assert.match(output.turtle, /weave:definition "Line 1\\n\\"Line 2\\""/);
    assert.match(output.graphml, /<node id="a&amp;&quot;&lt;">/);
    assert.match(output.graphml, /<edge id="r&amp;&quot;&lt;" source="a&amp;&quot;&lt;" target="z">/);
    assert.match(output.graphml, /A &amp; &lt; &gt; &quot; &apos; \[test\]/);
    assert.ok(output.graphml.indexOf('<node id="a&amp;&quot;&lt;">') < output.graphml.indexOf('<node id="z">'));
    assert.ok(output.graphml.indexOf('<edge id="a-link"') < output.graphml.indexOf('<edge id="r&amp;&quot;&lt;"'));
    assert.match(output.mermaid, /n0\["A test"\]/);
    assert.doesNotMatch(output.mermaid, /A & < >|\[test\]/);
    assert.match(output.markdown, /\[https:\/\/example\.test\/a\?x=1&y=2\]\(https:\/\/example\.test\/a\?x=1&y=2\)/);
    assert.match(output.markdown, /Status: invalid/);
});

test("slices reusable context by initiative and preserves provenance and uncertainty", () => {
    const model = normalizeScope({
        ...scope(),
        assumptions: ["Assumption retained"],
        unknowns: ["Unknown retained"],
    });
    const snapshot = structuredClone(model);
    const context = generateContext(model, { initiative: "patient-experience" });
    assert.equal(context.title, "patient-experience");
    assert.deepEqual(context.concepts.map((item: { id: string }) => item.id), ["clinical-operations", "patient-experience"]);
    assert.deepEqual(context.facts.map((item: { id: string }) => item.id), ["clinical-operations"]);
    assert.equal(context.concepts[1].provenance[0].status, "proposed");
    assert.deepEqual(context.relationships.map((item: { id: string }) => item.id), ["patient-experience-parent"]);
    assert.deepEqual(context.assumptions, ["Assumption retained"]);
    assert.deepEqual(context.unknowns, ["Unknown retained"]);
    assert.deepEqual(model, snapshot);
});

test("applies context selector precedence and returns the full model without a selector", () => {
    const model = normalizeScope(scope());
    const domain = generateContext(model, { domain: "clinical-operations", subdomain: "patient" });
    assert.equal(domain.title, "clinical-operations");
    assert.deepEqual(domain.concepts.map((item: { id: string }) => item.id), ["patient", "clinical-operations", "patient-experience"]);
    assert.deepEqual(domain.facts.map((item: { id: string }) => item.id), ["patient", "clinical-operations"]);
    const all = generateContext(model);
    assert.equal(all.title, "Healthcare");
    assert.equal(all.concepts.length, 3);
    assert.equal(all.facts.length, 2);
    assert.equal(all.relationships.length, 2);
});


test("maps all JSON-LD fields with scoped provenance and identifier relationship endpoints", () => {
    const model = normalizeScope(scope());
    const document = JSON.parse(serializeOntology(model).jsonld);
    const context = document["@context"];
    for (const field of ["version", "attributes", "cardinality", "provenance", "relationships", "assumptions", "unknowns"]) {
        assert.ok(context[field] || context.relationships["@context"]?.[field], `missing mapping for ${field}`);
    }
    assert.equal(context.version, "weave:version");
    assert.equal(context.attributes["@id"], "weave:attributes");
    assert.equal(context.provenance["@context"].source, "weave:source");
    assert.equal(context.provenance["@context"].status, "weave:status");
    const relationshipContext = context.relationships["@context"];
    assert.equal(relationshipContext.type, "weave:predicate");
    assert.equal(relationshipContext.cardinality, "weave:cardinality");
    assert.equal(relationshipContext.source["@type"], "@id");
    assert.equal(relationshipContext.target["@type"], "@id");
    const concept = document["@graph"].find((item: { id: string }) => item.id === "urn:weave:healthcare:patient-experience");
    const relationship = concept.relationships[0];
    const expanded = Object.fromEntries(Object.entries(relationship).map(([key, value]) => {
        const term = key === "id" ? "@id" : relationshipContext[key]["@id"] ?? relationshipContext[key];
        return [term.replace(/^weave:/, context.weave), value];
    }));
    assert.equal(expanded["urn:weave:predicate"], "initiativeOf");
    assert.equal(expanded["urn:weave:source"], "urn:weave:healthcare:patient-experience");
    assert.equal(expanded["urn:weave:target"], "urn:weave:healthcare:clinical-operations");
    assert.equal(expanded["urn:weave:cardinality"], "many-to-one");
});

test("preserves nested attributes, assumptions, and unknowns as JSON literals during expansion", () => {
    const attributes = {
        owners: [{ name: "A", roles: ["admin", "editor"] }],
        source: { nested: true, identifiers: ["one", "two"] },
        flags: { active: true, retired: false },
        count: 2,
        nothing: null,
    };
    const assumptions = [{ scope: "care", candidates: [{ id: "a" }, [1, 2]] }];
    const unknowns = [{ questions: ["which?"], metadata: { priority: 1, resolved: null } }];
    const base = scope();
    const model = normalizeScope({
        ...base,
        concepts: base.concepts.map((item, index) => index === 0 ? { ...item, attributes } : item),
        assumptions,
        unknowns,
    });
    const document = JSON.parse(serializeOntology(model).jsonld);
    const context = document["@context"];
    const concept = document["@graph"].find((item: { id: string }) => item.id === "urn:weave:healthcare:patient");
    const expandJsonLiteral = (value: unknown, definition: Record<string, string>) => {
        assert.equal(definition["@type"], "@json");
        assert.match(definition["@id"], /^weave:/);
        return { "@value": value, "@type": definition["@type"] };
    };
    assert.deepEqual(expandJsonLiteral(concept.attributes, context.attributes), {
        "@value": attributes,
        "@type": "@json",
    });
    assert.deepEqual(expandJsonLiteral(document.assumptions, context.assumptions), {
        "@value": assumptions,
        "@type": "@json",
    });
    assert.deepEqual(expandJsonLiteral(document.unknowns, context.unknowns), {
        "@value": unknowns,
        "@type": "@json",
    });
});

test("groups SHACL relationship shapes and semantically covers every allowed target class", () => {
    const model = ontology([
        concept("domain", "Domain"),
        concept("initiative", "Initiative"),
        concept("kpi", "KPI"),
        concept("process", "Process"),
    ], [
        { id: "initiative-parent", source: "initiative", target: "domain", type: "initiativeOf" },
        { id: "initiative-measurement", source: "kpi", target: "initiative", type: "measures" },
        { id: "process-measurement", source: "kpi", target: "process", type: "measures" },
    ]);
    assert.deepEqual(validateOntology(model), []);
    const output = serializeOntology(model).shacl;
    const measuresShapes = output.split(/\n\n/).filter(block => block.includes("sh:path weave:measures"));
    assert.equal(measuresShapes.length, 1);
    assert.match(measuresShapes[0], /sh:targetClass weave:KPI/);
    assert.match(measuresShapes[0], /sh:or \(/);
    const allowedTargets = [...measuresShapes[0].matchAll(/sh:class weave:([A-Za-z]+)/g)].map(match => match[1]).sort();
    assert.deepEqual(allowedTargets, ["Initiative", "Process"]);
    for (const relationship of model.relationships.filter((item: { type: string }) => item.type === "measures")) {
        const target = model.concepts.find((item: { id: string }) => item.id === relationship.target);
        assert.ok(allowedTargets.includes(target.type), `missing ${target.type}`);
    }
    assert.doesNotMatch(output, /weave:(?:initiative-measurement|process-measurement)Shape/);
});

test("round-trips hierarchy-only parent edges through every serialization format", () => {
    const model = ontology([
        concept("industry-a", "Industry"),
        concept("industry-b", "Industry"),
        concept("domain", "Domain"),
    ], [], [
        { parent: "industry-a", child: "domain" },
        { parent: "industry-b", child: "industry-a" },
    ]);
    assert.deepEqual(validateOntology(model), []);
    const output = serializeOntology(model);
    const reversed = serializeOntology({ ...model, hierarchy: [...model.hierarchy].reverse() });
    assert.deepEqual(output, reversed);
    const document = JSON.parse(output.jsonld);
    const domain = document["@graph"].find((item: { id: string }) => item.id === "urn:weave:x:domain");
    assert.equal(domain.relationships.length, 1);
    assert.equal(domain.relationships[0].type, "parent");
    assert.equal(domain.relationships[0].target, "urn:weave:x:industry-a");
    assert.match(output.turtle, /<urn:weave:x:domain> weave:parent <urn:weave:x:industry-a>/);
    assert.match(output.turtle, /<urn:weave:x:industry-a> weave:parent <urn:weave:x:industry-b>/);
    const parentShapes = output.shacl.split(/\n\n/).filter(block => block.includes("sh:path weave:parent"));
    assert.equal(parentShapes.length, 2);
    assert.match(output.shacl, /sh:targetClass weave:Domain/);
    assert.match(output.shacl, /sh:class weave:Industry/);
    assert.match(output.graphml, /<edge id="hierarchy:domain:industry-a" source="domain" target="industry-a">/);
    assert.match(output.graphml, /<data key="predicate">parent<\/data>/);
    assert.match(output.mermaid, /n0 -->|parent| n1/);
    assert.match(output.markdown, /`domain` \*\*parent\*\* `industry-a` \(many-to-one\)/);
    assert.match(output.markdown, /`industry-a` \*\*parent\*\* `industry-b` \(many-to-one\)/);
});

test("uses hierarchy parent edges in SHACL and Markdown cycle analysis", () => {
    const model = ontology([
        concept("industry-a", "Industry"),
        concept("industry-b", "Industry"),
    ], [], [
        { parent: "industry-b", child: "industry-a" },
        { parent: "industry-a", child: "industry-b" },
    ]);
    const output = serializeOntology(model);
    assert.match(output.turtle, /weave:parent/);
    assert.match(output.shacl, /weave:parent\|weave:initiativeOf\|weave:subdomainOf\)\+ \$this/);
    assert.match(output.markdown, /Status: invalid/);
    assert.match(output.markdown, /hierarchy cycle at industry-a/);
});

test("includes incoming and outgoing hierarchy neighbors and retained edges in scoped context", () => {
    const model = ontology([
        concept("industry", "Industry"),
        concept("domain", "Domain"),
        concept("initiative", "Initiative"),
    ], [], [
        { parent: "industry", child: "domain" },
        { parent: "domain", child: "initiative" },
    ]);
    const incoming = generateContext(model, { initiative: "initiative" });
    assert.deepEqual(incoming.concepts.map((item: { id: string }) => item.id), ["domain", "initiative"]);
    assert.deepEqual(incoming.hierarchy, [{ parent: "domain", child: "initiative" }]);
    const outgoing = generateContext(model, { industry: "industry" });
    assert.deepEqual(outgoing.concepts.map((item: { id: string }) => item.id), ["industry", "domain"]);
    assert.deepEqual(outgoing.hierarchy, [{ parent: "industry", child: "domain" }]);
    assert.deepEqual(generateContext(model).hierarchy, model.hierarchy);
});

test("encodes Turtle concept classes injectively while preserving simple names", () => {
    const model = ontology([concept("a1", "Actor"), concept("a-1", "Actor"), concept("patient", "Actor")]);
    const turtle = serializeOntology(model).turtle;
    assert.match(turtle, /weave:Patient a owl:Class/);
    assert.match(turtle, /<urn:weave:x:a1> a weave:Concept, weave:A1,/);
    assert.match(turtle, /<urn:weave:x:a-1> a weave:Concept, weave:A_2d_1,/);
    assert.notEqual(
        turtle.match(/<urn:weave:x:a1> a weave:Concept, (weave:[^,]+),/)![1],
        turtle.match(/<urn:weave:x:a-1> a weave:Concept, (weave:[^,]+),/)![1],
    );
});

test("percent-encodes Markdown link backslashes, whitespace, quotes, and delimiters", () => {
    const model = normalizeScope(scope());
    model.concepts[0].provenance[0].source = "https://example.test/a\\b (draft) \"q\" 'r'\nnext\t[x]";
    const markdown = serializeOntology(model).markdown;
    assert.match(markdown, /\]\(https:\/\/example\.test\/a%5Cb%20%28draft%29%20%22q%22%20%27r%27%0Anext%09%5Bx%5D\)/);
    assert.doesNotMatch(markdown, /\]\(https:\/\/example\.test\/a\\b/);
});

test("escapes Turtle backspace and form feed and rejects XML-forbidden code points", () => {
    const model = normalizeScope({ ...scope(), assumptions: ["back\bform\f"] });
    const output = serializeOntology(model);
    assert.match(output.turtle, /weave:assumption "back\\bform\\f"/);
    model.concepts[0].name = "Forbidden\u0000";
    assert.throws(() => serializeOntology(model), /XML 1\.0 forbidden code point U\+0000/);
    model.concepts[0].name = "Forbidden\u000b";
    assert.throws(() => serializeOntology(model), /XML 1\.0 forbidden code point U\+000B/);
});


test("renders the complete local editor without external resources or inline handlers", () => {
    const model = normalizeScope(scope());
    const html = renderOntologyHtml(model);
    for (const expected of ["Graph", "Entities", "Relationships", "Hierarchy", "Add concept", "Merge duplicates", "Compare versions", "Download scope", "Edit relationship", "Remove relationship"]) {
        assert.match(html, new RegExp(expected, "i"));
    }
    assert.doesNotMatch(html, /localStorage|https?:\/\//);
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
    assert.match(html, />Patient Experience<\/tspan>/);
    assert.match(html, />Improvement<\/tspan>/);
    const reversed = normalizeScope({
        ...model,
        concepts: [...model.concepts].reverse(),
        relationships: [...model.relationships].reverse(),
        hierarchy: [...model.hierarchy].reverse(),
    });
    assert.equal(
        renderOntologyHtml(model).match(/<svg[\s\S]*?<\/svg>/)?.[0],
        renderOntologyHtml(reversed).match(/<svg[\s\S]*?<\/svg>/)?.[0],
    );
});

test("edits and downloads a validated scope in a real Chromium browser without external requests", { timeout: 60000 }, async () => {
    const model = normalizeScope({
        ...scope(),
        concepts: [
            ...scope().concepts,
            {
                id: "patient-copy",
                name: "Patient Copy",
                type: "Actor",
                definition: "Person receiving care",
                attributes: { duplicateReview: "confirmed" },
                provenance: [{ source: "duplicate-review", status: "accepted" }],
            },
            {
                id: "healthcare-industry",
                name: "Healthcare Industry",
                type: "Industry",
                definition: "Healthcare industry scope",
                provenance: [{ source: "synthetic", status: "accepted" }],
            },
        ],
        relationships: [...scope().relationships, { id: "patient-copy-link", source: "patient-copy", target: "clinical-operations", type: "relatedTo" }],
        hierarchy: [{ parent: "healthcare-industry", child: "clinical-operations" }],
        assumptions: ["Assumption retained in the editor"],
        unknowns: ["Unknown retained in the editor"],
        provenance: [{ source: "scope-review", status: "accepted" }],
    });
    model.concepts[0].attributes = { owner: "Care team" };
    model.concepts[0].knowledgeType = "industry-standard";
    model.concepts[0].review = { status: "accepted", reviewer: "Clinical reviewer", reviewedAt: "2026-12-27T00:00:00Z" };
    model.review = { status: "accepted", reviewer: "Model reviewer", reviewedAt: "2026-12-27T01:00:00Z" };
    const work = mkdtempSync(join(tmpdir(), "weave-ontology-html-"));
    const htmlPath = join(work, "ontology.html");
    writeFileSync(htmlPath, renderOntologyHtml(model));
    const runtime = resolveRuntime(root);
    const chromium = resolveChromium();
    assert.match(chromium.version, /Chromium|Chrome|Brave/);
    const browser = await runtime.require("@playwright/test").chromium.launch({
        executablePath: chromium.executablePath,
        headless: true,
    });
    const externalRequests: string[] = [];
    const pageErrors: string[] = [];
    let downloadCount = 0;
    try {
        const context = await browser.newContext({ acceptDownloads: true });
        await context.route(/^https?:\/\//, (route: any) => {
            externalRequests.push(route.request().url());
            return route.abort();
        });
        const page = await context.newPage();
        page.on("pageerror", (error: Error) => pageErrors.push(error.stack ?? error.message));
        page.on("download", () => { downloadCount += 1; });
        await page.goto(pathToFileURL(htmlPath).href);
        assert.deepEqual(pageErrors, []);
        const actionTypes = await page.evaluate(() => [
            "addConcept", "editConcept", "removeConcept", "addRelationship", "editRelationship", "removeRelationship", "mergeConcepts", "compareVersions", "downloadScope",
        ].map(name => typeof (window as any)[name]));
        assert.deepEqual(actionTypes, Array(9).fill("function"));

        await page.locator("#concept-filter").fill("clinical-operations");
        assert.equal(await page.locator(".graph-node:not([hidden])").count(), 1);
        await page.locator("#concept-filter").fill("patient-experience");
        await page.locator('.graph-node[data-concept-id="patient-experience"]').click();
        assert.match(await page.locator("#inspector").innerText(), /Improve patient experience/);
        assert.match(await page.locator("#inspector").innerText(), /proposed/);
        assert.match(await page.locator("#inspector").innerText(), /Assumption retained in the editor/);
        assert.match(await page.locator("#inspector").innerText(), /Unknown retained in the editor/);
        await page.locator("#concept-filter").fill("");

        await page.getByRole("tab", { name: "Hierarchy" }).click();
        const parent = page.locator('details.tree-item[data-concept-id="clinical-operations"]');
        assert.equal(await parent.getAttribute("open"), "");
        await parent.locator(":scope > summary").click();
        assert.equal(await parent.getAttribute("open"), null);
        const ancestor = page.locator('details.tree-item[data-concept-id="healthcare-industry"]');
        const child = page.locator('details.tree-item[data-concept-id="patient-experience"]');
        const unrelated = page.locator('details.tree-item[data-concept-id="patient"]');
        await page.locator("#concept-filter").fill("patient-experience");
        assert.equal(await child.isVisible(), true);
        assert.equal(await parent.isVisible(), true);
        assert.equal(await ancestor.isVisible(), true);
        assert.equal(await parent.getAttribute("open"), "");
        assert.equal(await ancestor.getAttribute("open"), "");
        assert.equal(await unrelated.isVisible(), false);
        await page.locator("#concept-filter").fill("");

        await page.getByRole("button", { name: "Compare versions", exact: true }).click();
        await page.locator("#compare-previous").fill(JSON.stringify({ ...model, concepts: model.concepts.filter((item: { id: string }) => item.id !== "healthcare-industry"), hierarchy: [] }));
        await page.locator("#compare-submit").click();
        const hierarchyComparison = await page.locator("#comparison-results").innerText();
        assert.match(hierarchyComparison, /Added hierarchy: healthcare-industry -> clinical-operations/);
        assert.match(hierarchyComparison, /Removed hierarchy: None/);
        assert.match(hierarchyComparison, /Added concepts: healthcare-industry/);
        assert.match(hierarchyComparison, /Added relationships: None/);
        await page.locator("#compare-close").click();

        await page.getByRole("button", { name: "Add concept", exact: true }).click();
        await page.locator("#concept-id").fill("new-actor");
        await page.locator("#concept-name").fill("New Actor");
        await page.locator("#concept-type").selectOption("Actor");
        await page.locator("#concept-definition").fill("Added in Brave");
        await page.locator("#concept-attributes").fill('{"review":{"owner":"Quality"}}');
        await page.locator("#concept-save").click();
        await page.getByRole("tab", { name: "Entities", exact: true }).click();
        await page.locator('.entity-select[data-concept-id="new-actor"]').click();
        await page.getByRole("button", { name: "Edit concept", exact: true }).click();
        await page.locator("#concept-definition").fill("Edited in Brave");
        await page.locator("#concept-save").click();
        assert.match(await page.locator("#inspector").innerText(), /Edited in Brave/);

        await page.getByRole("button", { name: "Add relationship", exact: true }).click();
        await page.locator("#relationship-id").fill("new-actor-patient");
        await page.locator("#relationship-source").selectOption("new-actor");
        await page.locator("#relationship-target").selectOption("patient");
        await page.locator("#relationship-type").selectOption("relatedTo");
        await page.locator("#relationship-save").click();
        await page.getByRole("tab", { name: "Relationships", exact: true }).click();
        assert.equal(await page.locator('tr[data-relationship-id="new-actor-patient"]').count(), 1);

        await page.getByRole("button", { name: "Add relationship", exact: true }).click();
        await page.locator("#relationship-id").fill("temporary-relationship");
        await page.locator("#relationship-source").selectOption("patient");
        await page.locator("#relationship-target").selectOption("clinical-operations");
        await page.locator("#relationship-type").selectOption("relatedTo");
        await page.locator("#relationship-save").click();
        assert.equal(await page.locator('tr[data-relationship-id="temporary-relationship"]').count(), 1);
        await page.locator('.relationship-remove[data-relationship-id="temporary-relationship"]').click();
        assert.equal(await page.locator('tr[data-relationship-id="temporary-relationship"]').count(), 0);

        await page.locator('.relationship-edit[data-relationship-id="new-actor-patient"]').click();
        await page.locator("#relationship-target").selectOption("clinical-operations");
        await page.locator("#relationship-cardinality").selectOption("one-to-many");
        await page.locator("#relationship-save").click();
        const editedRelationship = await page.locator('tr[data-relationship-id="new-actor-patient"]').innerText();
        assert.match(editedRelationship, /clinical-operations/);
        assert.match(editedRelationship, /one-to-many/);

        await page.getByRole("button", { name: "Compare versions", exact: true }).click();
        const comparisonBase = structuredClone(model);
        comparisonBase.concepts.find((item: { id: string }) => item.id === "patient").definition = "Before comparison";
        await page.locator("#compare-previous").fill(JSON.stringify(comparisonBase));
        await page.locator("#compare-submit").click();
        const comparison = await page.locator("#comparison-results").innerText();
        assert.match(comparison, /Added concepts: new-actor/);
        assert.match(comparison, /Changed concepts: patient/);
        assert.match(comparison, /Added relationships: new-actor-patient/);
        await page.locator("#compare-close").click();

        await page.getByRole("button", { name: "Compare versions", exact: true }).click();
        const changedBase = structuredClone(comparisonBase);
        changedBase.concepts.push(concept("new-actor", "Actor"));
        changedBase.relationships.push({ id: "new-actor-patient", source: "new-actor", target: "patient", type: "relatedTo", cardinality: "many-to-one" });
        await page.locator("#compare-previous").fill(JSON.stringify(changedBase));
        await page.locator("#compare-submit").click();
        const changedComparison = await page.locator("#comparison-results").innerText();
        assert.match(changedComparison, /Added relationships: None/);
        assert.match(changedComparison, /Changed relationships: new-actor-patient/);
        await page.locator("#compare-close").click();

        await page.getByRole("tab", { name: "Entities", exact: true }).click();
        await page.locator('.entity-select[data-concept-id="new-actor"]').click();
        await page.getByRole("button", { name: "Remove concept", exact: true }).click();
        await page.locator("#remove-confirm").click();
        assert.equal(await page.locator('.entity-select[data-concept-id="new-actor"]').count(), 0);
        await page.getByRole("tab", { name: "Relationships", exact: true }).click();
        assert.equal(await page.locator('tr[data-relationship-id="new-actor-patient"]').count(), 0);

        await page.getByRole("button", { name: "Merge duplicates", exact: true }).click();
        await page.locator("#merge-keep").selectOption("patient");
        await page.locator("#merge-duplicate").selectOption("patient-copy");
        await page.locator("#merge-submit").click();
        await page.getByRole("tab", { name: "Entities", exact: true }).click();
        assert.equal(await page.locator('.entity-select[data-concept-id="patient-copy"]').count(), 0);
        await page.locator('.entity-select[data-concept-id="patient"]').click();
        assert.match(await page.locator("#inspector").innerText(), /duplicate-review/);
        assert.match(await page.locator("#inspector").innerText(), /duplicateReview/);

        const downloadPromise = page.waitForEvent("download");
        await page.getByRole("button", { name: "Download scope", exact: true }).click();
        const download = await downloadPromise;
        assert.equal(download.suggestedFilename(), "healthcare-scope.json");
        const downloaded = JSON.parse(readFileSync(await download.path()!, "utf8"));
        assert.deepEqual(validateOntology(downloaded), []);
        assert.deepEqual(downloaded.assumptions, model.assumptions);
        assert.deepEqual(downloaded.unknowns, model.unknowns);
        assert.deepEqual(downloaded.provenance, model.provenance);
        assert.deepEqual(downloaded.review, model.review);
        assert.equal(downloaded.concepts.find((item: { id: string }) => item.id === "patient").knowledgeType, "industry-standard");
        assert.deepEqual(downloaded.concepts.find((item: { id: string }) => item.id === "patient").review, model.concepts[0].review);
        assert.equal(downloaded.concepts.find((item: { id: string }) => item.id === "patient").attributes.duplicateReview, "confirmed");
        assert.ok(downloaded.concepts.find((item: { id: string }) => item.id === "patient").provenance.some((item: { source: string }) => item.source === "duplicate-review"));
        assert.equal(downloaded.concepts.some((item: { id: string }) => item.id === "patient-copy"), false);

        const editorSecret = "synthetic-editor-secret-do-not-echo";
        await page.getByRole("button", { name: "Edit concept", exact: true }).click();
        await page.locator("#concept-attributes").fill(JSON.stringify({ owner: "Care team", duplicateReview: "confirmed", password: editorSecret }));
        await page.locator("#concept-save").click();
        await page.getByRole("button", { name: "Download scope", exact: true }).click();
        await page.waitForTimeout(200);
        assert.equal(downloadCount, 1, "secret-bearing edit must not download");
        const secretValidation = await page.locator("#validation-status").innerText();
        assert.match(secretValidation, /Secret-like field/);
        assert.doesNotMatch(secretValidation, new RegExp(editorSecret));
        assert.deepEqual(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length })), { local: 0, session: 0 });
        assert.doesNotMatch(readFileSync(htmlPath, "utf8"), new RegExp(editorSecret));
        assert.doesNotMatch(readFileSync(await download.path()!, "utf8"), new RegExp(editorSecret));
        await page.getByRole("button", { name: "Edit concept", exact: true }).click();
        await page.locator("#concept-attributes").fill(JSON.stringify({ owner: "Care team", duplicateReview: "confirmed" }));
        await page.locator("#concept-save").click();

        await page.getByRole("button", { name: "Add concept", exact: true }).click();
        await page.locator("#concept-id").fill("orphan-initiative");
        await page.locator("#concept-name").fill("Orphan Initiative");
        await page.locator("#concept-type").selectOption("Initiative");
        await page.locator("#concept-definition").fill("Invalid until a parent is supplied");
        await page.locator("#concept-save").click();
        await page.getByRole("button", { name: "Download scope", exact: true }).click();
        await page.waitForTimeout(200);
        assert.equal(downloadCount, 1);
        assert.match(await page.locator("#validation-status").innerText(), /expected one parent for orphan-initiative/);
        assert.deepEqual(externalRequests, []);
        assert.deepEqual(pageErrors, []);
    } finally {
        await browser.close();
        rmSync(work, { recursive: true, force: true });
    }
});


test("keeps download blocked after removing the final concept in a real Chromium browser", { timeout: 60000 }, async () => {
    const model = normalizeScope(ontology([concept("only-actor", "Actor")]));
    const work = mkdtempSync(join(tmpdir(), "weave-ontology-empty-"));
    const htmlPath = join(work, "ontology.html");
    writeFileSync(htmlPath, renderOntologyHtml(model));
    const runtime = resolveRuntime(root);
    const chromium = resolveChromium();
    assert.match(chromium.version, /Chromium|Chrome|Brave/);
    const browser = await runtime.require("@playwright/test").chromium.launch({ executablePath: chromium.executablePath, headless: true });
    const externalRequests: string[] = [];
    const pageErrors: string[] = [];
    let downloadCount = 0;
    try {
        const context = await browser.newContext({ acceptDownloads: true });
        await context.route(/^https?:\/\//, (route: any) => {
            externalRequests.push(route.request().url());
            return route.abort();
        });
        const page = await context.newPage();
        page.on("pageerror", (error: Error) => pageErrors.push(error.message));
        page.on("download", () => { downloadCount += 1; });
        await page.goto(pathToFileURL(htmlPath).href);

        await page.getByRole("button", { name: "Compare versions", exact: true }).click();
        await page.locator("#compare-previous").fill(JSON.stringify({ ...model, concepts: [] }));
        await page.locator("#compare-submit").click();
        assert.match(await page.locator("#compare-error").innerText(), /ontology concepts are required/);
        await page.locator("#compare-close").click();

        await page.getByRole("tab", { name: "Entities", exact: true }).click();
        await page.locator('.entity-select[data-concept-id="only-actor"]').click();
        await page.getByRole("button", { name: "Remove concept", exact: true }).click();
        await page.locator("#remove-confirm").click();
        assert.match(await page.locator("#validation-status").innerText(), /ontology concepts are required/);
        await page.getByRole("button", { name: "Download scope", exact: true }).click();
        await page.waitForTimeout(200);
        assert.equal(downloadCount, 0);
        assert.deepEqual(externalRequests, []);
        assert.deepEqual(pageErrors, []);
    } finally {
        await browser.close();
        rmSync(work, { recursive: true, force: true });
    }
});


const ontologyCapability = resolve(root, "enterprise/skills/discovery/ontology-generator");
const ontologyRunner = resolve(ontologyCapability, "scripts/run-workflow.mjs");
const ontologyExample = resolve(ontologyCapability, "examples/scope.json");
const ontologyArtifacts = [
    "discovery-context.json",
    "discovery-context.md",
    "ontology.graphml",
    "ontology.html",
    "ontology.jsonld",
    "ontology.mmd",
    "ontology.shacl.ttl",
    "ontology.ttl",
    "scope.json",
    "validation.json",
];

function ontologyTemporary(t: TestContext, prefix = "weave-ontology-runner-"): string {
    const directory = mkdtempSync(join(tmpdir(), prefix));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

function runOntology(scopePath: string, output: string, runner = ontologyRunner) {
    return spawnSync(process.execPath, [runner, "--scope", scopePath, "--out", output], { encoding: "utf8" });
}

function fileSnapshot(directory: string): Record<string, string> {
    if (!existsSync(directory)) return {};
    return Object.fromEntries(readdirSync(directory, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => {
        const path = join(entry.parentPath, entry.name);
        return [relative(directory, path), readFileSync(path).toString("base64")];
    }));
}

test("declares the canonical ontology skill contract and installed invocation", () => {
    const manifest = JSON.parse(readFileSync(resolve(ontologyCapability, "capability.json"), "utf8"));
    assert.equal(manifest.id, "weave.industry.ontology-generator");
    assert.equal(manifest.version, "1.0.0");
    assert.equal(manifest.edition, "ENTERPRISE");
    assert.deepEqual(manifest.dependencies.capabilities, [{ id: "weave.enterprise.discovery-analysis", version: ">=1.0.0 <2.0.0", required: true }]);
    assert.equal(manifest.safety.externalWrites, "approval-required");
    assert.equal(manifest.safety.approvalRequired, true);
    assert.equal(manifest.provenance.origin, "WEAVE-original");
    assert.deepEqual(manifest.compatibility.map((item: { status: string }) => item.status), ["Verified", "Untested", "Verified"]);
    for (const trigger of ["natural-language", "approved-document", "existing-ontology", "conversational"]) {
        assert.ok(manifest.inputs.some((input: { name: string }) => input.name === trigger), trigger);
    }
    for (const output of ["canonical-scope", "json-ld", "turtle", "shacl", "graphml", "mermaid", "markdown-discovery-context", "interactive-html", "validation-report", "version-comparison"]) {
        assert.ok(manifest.outputs.some((item: { name: string }) => item.name === output), output);
    }
    for (const script of manifest.scripts) assert.ok(existsSync(resolve(ontologyCapability, script)), script);
    const skill = readFileSync(resolve(ontologyCapability, "SKILL.md"), "utf8");
    assert.ok(skill.includes("node enterprise/skills/discovery/ontology-generator/scripts/run-workflow.mjs --scope <path> --out <empty-dir>"));
    for (const topic of ["AI-assisted", "human review", "Unsupported", "Extension", "Parent-impact", "secret"]) assert.match(skill, new RegExp(topic, "i"));
    assert.ok(skill.includes("A valid ontology or validation report is not production, legal, regulatory, clinical, financial, or compliance certification."));
    assert.deepEqual(validateCapabilities({ root, capabilityPaths: [
        "enterprise/skills/discovery/ontology-generator",
        "enterprise/skills/discovery/discovery-analysis",
    ] }), []);
});

test("runs the canonical workflow and preserves scope knowledge in every artifact", t => {
    const base = ontologyTemporary(t);
    const output = join(base, "output");
    const result = runOntology(ontologyExample, output);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readdirSync(output).sort(), ontologyArtifacts);
    const input = JSON.parse(readFileSync(ontologyExample, "utf8"));
    const canonical = JSON.parse(readFileSync(join(output, "scope.json"), "utf8"));
    assert.deepEqual(canonical, normalizeScope(input));
    assert.deepEqual(canonical.assumptions, input.assumptions);
    assert.deepEqual(canonical.unknowns, input.unknowns);
    assert.deepEqual(canonical.provenance, input.provenance);
    assert.deepEqual(JSON.parse(readFileSync(join(output, "discovery-context.json"), "utf8")), generateContext(canonical));
    const jsonld = JSON.parse(readFileSync(join(output, "ontology.jsonld"), "utf8"));
    assert.ok(jsonld["@graph"].some((item: { id: string }) => item.id === "urn:weave:healthcare:patient-experience"));
    const initiative = jsonld["@graph"].find((item: { id: string }) => item.id === "urn:weave:healthcare:patient-experience");
    assert.equal(initiative.relationships[0].target, "urn:weave:healthcare:clinical-operations");
    assert.match(readFileSync(join(output, "ontology.ttl"), "utf8"), /weave:initiativeOf/);
    assert.match(readFileSync(join(output, "ontology.shacl.ttl"), "utf8"), /sh:NodeShape/);
    assert.match(readFileSync(join(output, "ontology.graphml"), "utf8"), /<edge id="patient-experience-parent"/);
    assert.match(readFileSync(join(output, "ontology.mmd"), "utf8"), /Patient Experience Improvement/);
    assert.match(readFileSync(join(output, "discovery-context.md"), "utf8"), /Status: valid/);
    assert.match(readFileSync(join(output, "ontology.html"), "utf8"), /Compare versions/);
    const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
    assert.equal(validation.status, "valid");
    assert.deepEqual(validation.errors, []);
    assert.equal(validation.humanReview, "required");
    assert.deepEqual(validation.artifacts, ontologyArtifacts);
});

test("writes actionable diagnostics without completion for an invalid ontology", t => {
    const base = ontologyTemporary(t);
    const invalid = scope();
    invalid.concepts.push({ ...invalid.concepts[0] });
    const scopePath = join(base, "invalid.json");
    writeFileSync(scopePath, JSON.stringify(invalid));
    const output = join(base, "output");
    const result = runOntology(scopePath, output);
    assert.equal(result.status, 1);
    assert.deepEqual(readdirSync(output), ["validation.json"]);
    const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
    assert.equal(validation.status, "invalid");
    assert.ok(validation.errors.includes("duplicate concept id: patient"));
    assert.match(validation.diagnostics[0].action, /correct/i);
    assert.equal(Object.hasOwn(validation, "artifacts"), false);
    assert.match(result.stderr, /duplicate concept id: patient/);
});

test("preserves valid existing output when a later run fails", t => {
    const base = ontologyTemporary(t);
    const output = join(base, "output");
    const first = runOntology(ontologyExample, output);
    assert.equal(first.status, 0, first.stderr);
    const before = fileSnapshot(output);
    const invalidPath = join(base, "invalid.json");
    writeFileSync(invalidPath, "{");
    const second = runOntology(invalidPath, output);
    assert.equal(second.status, 1);
    assert.match(second.stderr, /empty|existing/i);
    assert.deepEqual(fileSnapshot(output), before);
    assert.equal(JSON.parse(readFileSync(join(output, "validation.json"), "utf8")).status, "valid");
});

test("executes copied installed output with source reads and network denied", { skip: process.platform !== "darwin" ? "macOS sandbox-exec is required" : false, timeout: 60000 }, t => {
    const base = ontologyTemporary(t, "weave-ontology-installed-");
    const target = join(base, "installed");
    const stateHome = join(base, "state");
    const install = spawnSync(process.execPath, [
        resolve(root, "packages/validator/dist/packages/cli/src/cli.js"), "install", "--host", "kimi-code", "--target", target,
        "--id", "weave.industry.ontology-generator", "--yes",
    ], { encoding: "utf8", env: { ...process.env, WEAVE_STATE_HOME: stateHome } });
    assert.equal(install.status, 0, install.stderr);
    const plan = JSON.parse(install.stdout);
    assert.deepEqual(plan.capabilities, {
        "weave.enterprise.discovery-analysis": "1.0.0",
        "weave.industry.ontology-generator": "1.0.0",
    });
    const consumer = join(base, "consumer");
    cpSync(target, consumer, { recursive: true });
    const installedSnapshot = fileSnapshot(consumer);
    const scopePath = join(base, "scope.json");
    cpSync(ontologyExample, scopePath);
    const output = join(base, "output");
    const quote = (value: string) => `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    const profile = `(version 1)\n(allow default)\n(deny file-read* (subpath ${quote(root)}))\n(deny network-outbound)\n(deny network-inbound)\n`;
    const denied = spawnSync("sandbox-exec", ["-p", profile, process.execPath, "-e", 'require("node:fs").readFileSync(process.argv[1], "utf8")', resolve(root, "registry.json")], { encoding: "utf8" });
    assert.notEqual(denied.status, 0, "sandbox must deny reads from the source checkout");
    const runner = resolve(consumer, ".kimi-code/skills/ontology-generator/scripts/run-workflow.mjs");
    const result = spawnSync("sandbox-exec", ["-p", profile, process.execPath, runner, "--scope", scopePath, "--out", output], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readdirSync(output).sort(), ontologyArtifacts);
    assert.deepEqual(fileSnapshot(consumer), installedSnapshot);
    const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
    assert.equal(validation.status, "valid");
    const context = JSON.parse(readFileSync(join(output, "discovery-context.json"), "utf8"));
    assert.deepEqual(context.concepts.map((item: { id: string }) => item.id), ["healthcare-industry", "clinical-operations", "patient", "patient-experience"]);
    assert.deepEqual(context.relationships.map((item: { id: string }) => item.id), ["patient-experience-parent", "patient-clinical-operations"]);
    const residue = Object.keys(fileSnapshot(stateHome)).filter(path => path.endsWith(".tmp") || path.endsWith("active.json"));
    assert.deepEqual(residue, []);
});


test("rejects nested credentials, sessions, and token-bearing values without output or secret echo", t => {
    const base = ontologyTemporary(t, "weave-ontology-secrets-");
    const cases = [
        {
            id: "password-field",
            secret: "synthetic-password-do-not-echo",
            mutate(input: any) { input.concepts[0].attributes = { nested: { password: "synthetic-password-do-not-echo" } }; },
        },
        {
            id: "session-field",
            secret: "synthetic-session-do-not-echo",
            mutate(input: any) { input.changeLog = [{ action: "import", session: { id: "synthetic-session-do-not-echo" } }]; },
        },
        {
            id: "token-provenance-url",
            secret: "synthetic-token-do-not-echo",
            mutate(input: any) { input.concepts[0].provenance[0].source = `https://example.test/source?access_token=synthetic-token-do-not-echo`; },
        },
        {
            id: "bearer-assumption",
            secret: "synthetic-bearer-do-not-echo",
            mutate(input: any) { input.assumptions = ["Authorization: Bearer synthetic-bearer-do-not-echo"]; },
        },
    ];
    for (const item of cases) {
        const input = scope();
        item.mutate(input);
        const scopePath = join(base, `${item.id}.json`);
        writeFileSync(scopePath, JSON.stringify(input));
        const output = join(base, `${item.id}-output`);
        const result = runOntology(scopePath, output);
        assert.equal(result.status, 1, item.id);
        assert.equal(existsSync(output), false, `${item.id} must not create output`);
        assert.doesNotMatch(result.stderr, new RegExp(item.secret));
        assert.doesNotMatch(result.stdout, new RegExp(item.secret));
        assert.match(result.stderr, /secret|credential|session|token/i);
    }
});

test("enforces canonical JSON schema before normalization in the production runner", t => {
    const base = ontologyTemporary(t, "weave-ontology-schema-cli-");
    const cases = [
        {
            id: "missing-name",
            expected: /name|required/i,
            mutate(input: any) { delete input.concepts[0].name; },
        },
        {
            id: "missing-required-array",
            expected: /relationships|required/i,
            mutate(input: any) { delete input.relationships; },
        },
        {
            id: "additional-property",
            expected: /additional|unexpected/i,
            mutate(input: any) { Object.assign(input, { unexpected: true }); },
        },
    ];
    for (const item of cases) {
        const input = scope();
        item.mutate(input);
        const scopePath = join(base, `${item.id}.json`);
        writeFileSync(scopePath, JSON.stringify(input));
        const output = join(base, `${item.id}-output`);
        const result = runOntology(scopePath, output);
        assert.equal(result.status, 1, item.id);
        assert.deepEqual(readdirSync(output), ["validation.json"]);
        const validation = JSON.parse(readFileSync(join(output, "validation.json"), "utf8"));
        assert.equal(validation.status, "invalid");
        assert.match(validation.errors.join("\n"), item.expected);
        assert.equal(Object.hasOwn(validation, "artifacts"), false);
    }
});


test("normalizes and exports typed knowledge, model provenance, and review state", () => {
    const input: any = scope();
    const knowledgeTypes = ["industry-standard", "organization-specific", "assumption"];
    input.concepts = input.concepts.map((item: any, index: number) => ({
        ...item,
        knowledgeType: knowledgeTypes[index],
        review: { status: index === 0 ? "accepted" : "proposed", reviewer: index === 0 ? "Industry reviewer" : null, reviewedAt: index === 0 ? "2026-12-27T00:00:00Z" : null },
    }));
    input.concepts.push({
        id: "unresolved-knowledge", name: "Unresolved Knowledge", type: "Entity", definition: "Knowledge requiring clarification",
        knowledgeType: "unknown", review: { status: "rejected", reviewer: "Reviewer", reviewedAt: "2026-12-27T01:00:00Z" },
        provenance: [{ source: "review", status: "rejected" }],
    });
    Object.assign(input, {
        review: { status: "proposed", reviewer: null, reviewedAt: null },
        provenance: [{ source: "model-source", status: "accepted" }],
    });
    const model = normalizeScope(input);
    assert.equal(model.review.status, "proposed");
    assert.deepEqual(model.concepts.map((item: { knowledgeType: string }) => item.knowledgeType), ["industry-standard", "organization-specific", "assumption", "unknown"]);
    assert.equal(model.concepts[0].review.reviewer, "Industry reviewer");
    assert.equal(model.concepts[0].provenance[0].status, "accepted");
    const defaults = normalizeScope(scope());
    assert.equal(defaults.review.status, "proposed");
    assert.equal(defaults.concepts[0].knowledgeType, "organization-specific");
    assert.equal(defaults.concepts[0].review.status, "accepted");
    assert.equal(validateSchema(model), true, JSON.stringify(validateSchema.errors));

    const context = generateContext(model);
    assert.deepEqual(context.provenance, model.provenance);
    assert.deepEqual(context.review, model.review);
    assert.deepEqual(context.concepts.map((item: { knowledgeType: string }) => item.knowledgeType), knowledgeTypes.concat("unknown"));
    const output = serializeOntology(model);
    const document = JSON.parse(output.jsonld);
    assert.deepEqual(document.provenance, model.provenance);
    assert.deepEqual(document.review, model.review);
    const initiative = document["@graph"].find((item: { id: string }) => item.id === "urn:weave:healthcare:patient-experience");
    assert.equal(initiative.knowledgeType, "assumption");
    assert.deepEqual(initiative.review, model.concepts[2].review);
    assert.match(output.turtle, /weave:knowledgeType "industry-standard"/);
    assert.match(output.turtle, /weave:reviewStatus "proposed"/);
    assert.match(output.graphml, /key="knowledgeType"/);
    assert.match(output.graphml, /key="reviewStatus"/);
    assert.match(output.markdown, /industry-standard/);
    assert.match(output.markdown, /Model review: proposed/);
    assert.match(output.markdown, /model-source/);
});

test("compares changed relationship targets and cardinality", () => {
    const before = ontology([
        concept("actor", "Actor"), concept("process-a", "Process"), concept("process-b", "Process"),
    ], [{ id: "performance", source: "actor", target: "process-a", type: "performs", cardinality: "many-to-one" }]);
    const after = normalizeScope({
        ...before,
        relationships: [{ ...before.relationships[0], target: "process-b", cardinality: "one-to-many" }],
    });
    const comparison = compareOntologies(before, after);
    assert.equal(comparison.changedRelationships.length, 1);
    assert.equal(comparison.changedRelationships[0].target, "process-b");
    assert.equal(comparison.changedRelationships[0].cardinality, "one-to-many");
});

test("compares linked parent ontology versions without copying parent concepts", () => {
    const base = ontology([concept("claims-assessment", "Domain")]);
    const extension = extendOntology(base, {
        version: "1.1.0",
        concepts: [concept("fraud-detection", "Initiative")],
        relationships: [{ id: "fraud-parent", source: "fraud-detection", target: "claims-assessment", type: "initiativeOf" }],
    });
    const linked = normalizeScope({
        ...extension,
        version: "2.0.0",
        parentOntologies: extension.parentOntologies.map((item: { id: string; version: string }) => ({ ...item, version: "2.0.0" })),
    });
    const comparison = compareOntologies(extension, linked);
    assert.deepEqual(comparison.removedConcepts, []);
    assert.ok(comparison.parentImpacts.some((item: { parentId: string; fromVersion?: string; toVersion?: string }) =>
        item.parentId === "x" && item.fromVersion === "1.0.0" && item.toVersion === "2.0.0"));
});

test("selects industry, actor, process, and agent-role context and rejects invalid selectors", () => {
    const model = normalizeScope({
        ...scope(),
        concepts: [
            { ...concept("healthcare", "Industry"), name: "Healthcare" },
            { ...concept("care", "Domain"), name: "Care" },
            { ...concept("clinician", "Actor"), name: "Clinician", attributes: { agentRoles: ["care-agent"] } },
            { ...concept("treatment", "Process"), name: "Treatment" },
        ],
        relationships: [{ id: "performance", source: "clinician", target: "treatment", type: "performs" }],
        hierarchy: [{ parent: "healthcare", child: "care" }],
    });
    assert.deepEqual(generateContext(model, { industry: "healthcare" }).concepts.map((item: { id: string }) => item.id), ["healthcare", "care"]);
    assert.deepEqual(generateContext(model, { actor: "clinician" }).concepts.map((item: { id: string }) => item.id), ["clinician", "treatment"]);
    assert.deepEqual(generateContext(model, { process: "treatment" }).concepts.map((item: { id: string }) => item.id), ["clinician", "treatment"]);
    assert.deepEqual(generateContext(model, { agentRole: "care-agent" }).concepts.map((item: { id: string }) => item.id), ["clinician", "treatment"]);
    assert.throws(() => generateContext(model, { unsupported: "healthcare" }), /unsupported selector/i);
    assert.throws(() => generateContext(model, { industry: "missing" }), /missing selected/i);
    assert.throws(() => generateContext(model, { industry: undefined }), /missing selected/i);
    assert.throws(() => generateContext(model, { actor: "treatment" }), /expected.*Actor/i);
    assert.throws(() => generateContext(model, { agentRole: "missing" }), /missing selected/i);
});

test("detects normalized-name duplicates and conflicting definitions", () => {
    const duplicate = ontology([
        { ...concept("first", "Actor"), name: " Patient   Care ", definition: "Same" },
        { ...concept("second", "Actor"), name: "patient-care", definition: "Same" },
    ], [{ id: "link", source: "first", target: "second", type: "relatedTo" }]);
    assert.ok(validateOntology(duplicate).some((error: string) => /duplicate concept name/i.test(error)));
    const conflicting = ontology([
        { ...concept("first", "Constraint"), name: " Access   Rule ", definition: "Allow approved access" },
        { ...concept("second", "Constraint"), name: "access-rule", definition: "Deny all access" },
    ], [{ id: "link", source: "first", target: "second", type: "relatedTo" }]);
    const errors = validateOntology(conflicting);
    assert.ok(errors.some((error: string) => /conflicting definition/i.test(error)), errors.join("\n"));
});

test("reports disconnected concepts with corrections", () => {
    const errors = validateOntology(ontology([concept("actor", "Actor"), concept("process", "Process")]));
    assert.ok(errors.includes("disconnected concept: actor; add a relationship or hierarchy entry connecting it to the ontology"));
    assert.ok(errors.includes("disconnected concept: process; add a relationship or hierarchy entry connecting it to the ontology"));
});


test("rejects secret-bearing models before HTML generation without echoing secrets", () => {
    const secret = "synthetic-html-secret-do-not-echo";
    const model = normalizeScope(scope());
    model.concepts[0].attributes = { password: secret };
    assert.throws(() => renderOntologyHtml(model), (error: Error) => {
        assert.match(error.message, /Secret-like field/);
        assert.doesNotMatch(error.message, new RegExp(secret));
        return true;
    });
});

test("requires incremented extension versions and serializes parent and supersession versions", () => {
    const base = ontology([concept("claims-assessment", "Domain")]);
    const snapshot = structuredClone(base);
    assert.throws(() => extendOntology(base, {
        version: "1.0.0",
        concepts: [concept("fraud-detection", "Initiative")],
        relationships: [],
    }), /version.*differ|unchanged/i);
    assert.deepEqual(base, snapshot);
    const after = extendOntology(base, {
        version: "1.1.0",
        concepts: [concept("fraud-detection", "Initiative")],
        relationships: [{ id: "fraud-parent", source: "fraud-detection", target: "claims-assessment", type: "initiativeOf" }],
    });
    assert.equal(after.version, "1.1.0");
    assert.deepEqual(after.supersedes, [{ id: "x", version: "1.0.0" }]);
    const output = serializeOntology(after);
    const document = JSON.parse(output.jsonld);
    assert.equal(document.parentOntologies[0].version, "1.0.0");
    assert.equal(document.supersedes[0].version, "1.0.0");
    assert.match(output.turtle, /weave:parentOntology[\s\S]*weave:version "1\.0\.0"/);
    assert.match(output.turtle, /weave:supersedes[\s\S]*weave:version "1\.0\.0"/);
});
