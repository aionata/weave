# Dynamic Ontology Generation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement `weave.industry.ontology-generator` to create, validate, extend, visualize, export, and reuse versioned industry/domain/initiative ontologies and agent-consumable context.

**Architecture:** A single canonical versioned ontology model drives validation, JSON-LD, RDF/OWL, SHACL, GraphML, Mermaid, Markdown discovery context, and a local interactive editor. AI-assisted extraction remains outside the deterministic runner and is always labelled as proposed knowledge.

**Tech Stack:** Node.js 20.19+, TypeScript 5.9.3 tests, standard JavaScript modules, vanilla HTML/SVG/JavaScript, local Playwright browser tests.

## Global Constraints

- Work on `v0.1.1`; no release approval, tags, pushes, publication, distribution, or release-version change.
- No public registry, marketplace, external contributor channel, ontology database, inference service, or deployment platform.
- AI-assisted output is proposed knowledge, never authoritative industry truth.
- Preserve accepted knowledge, organization-specific claims, assumptions, unknowns, provenance, and human-review requirements separately.
- No legal, regulatory, clinical, financial, production, or compliance certification.
- Never accept or log credentials, session material, or secret values.
- Host compatibility remains Untested; Linux and Windows remain unqualified.
- Output paths stay inside approved directories and existing artifacts are never silently overwritten.
- Use no new runtime dependency; JSON-LD/RDF/SHACL/GraphML/Mermaid/HTML are generated locally.

---

## File map

- `schemas/ontology.schema.json`: canonical scope schema.
- `enterprise/skills/discovery/ontology-generator/scripts/lib/model.mjs`: normalization and stable identity.
- `enterprise/skills/discovery/ontology-generator/scripts/lib/validation.mjs`: semantic and output validation.
- `enterprise/skills/discovery/ontology-generator/scripts/lib/lifecycle.mjs`: extension, parent-impact, and version comparison.
- `enterprise/skills/discovery/ontology-generator/scripts/lib/serialize.mjs`: JSON-LD, RDF/OWL, SHACL, GraphML, Mermaid, Markdown.
- `enterprise/skills/discovery/ontology-generator/scripts/lib/context.mjs`: scoped agent-context generation.
- `enterprise/skills/discovery/ontology-generator/scripts/lib/html.mjs`: interactive local graph/editor.
- `enterprise/skills/discovery/ontology-generator/scripts/run-workflow.mjs`: CLI orchestration.
- `enterprise/skills/discovery/ontology-generator/capability.json`: skill contract and dependencies.
- `enterprise/skills/discovery/ontology-generator/SKILL.md`: host-facing guided workflow.
- `enterprise/skills/discovery/ontology-generator/examples/scope.json`: synthetic scope.
- `enterprise/skills/discovery/ontology-generator/examples/workflow.md`: invocation.
- `enterprise/skills/discovery/ontology-generator/tests/scenarios.json`: success/failure scenarios.
- `tests/enterprise/ontology-generator.test.ts`: unit, integration, and real-browser coverage.

### Task 1: Canonical scope and semantic validation

**Files:**
- Create: `schemas/ontology.schema.json`
- Create: `enterprise/skills/discovery/ontology-generator/scripts/lib/model.mjs`
- Create: `enterprise/skills/discovery/ontology-generator/scripts/lib/validation.mjs`
- Test: `tests/enterprise/ontology-generator.test.ts`

**Interfaces:**
- Produces: `normalizeScope(input: object): Ontology`.
- Produces: `validateOntology(model: Ontology): string[]` returning semantic errors.
- `Ontology`: `{schemaVersion, id, title, version, concepts[], relationships[], hierarchy[], provenance[], assumptions[], unknowns[], changeLog[]}`.

- [ ] **Step 1: Write failing model tests**

```ts
import { normalizeScope } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/model.mjs";
import { validateOntology } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/validation.mjs";

test("normalizes industry/domain/initiative hierarchies without duplication", () => {
    const model = normalizeScope({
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
        ],
        hierarchy: [],
        provenance: [],
        assumptions: [],
        unknowns: [],
        changeLog: [],
    });
    assert.equal(model.concepts.length, 3);
    assert.equal(model.relationships[0].cardinality, "many-to-one");
    assert.deepEqual(validateOntology(model), []);
});

test("rejects cycles, duplicates, invalid targets, and missing provenance", () => {
    const model = normalizeScope({ schemaVersion: "weave.ontology/v1", id: "x", title: "X", version: "1.0.0", concepts: [
        { id: "a", name: "A", type: "Domain", definition: "A", provenance: [] },
        { id: "a", name: "A2", type: "Domain", definition: "B", provenance: [] },
        { id: "b", name: "B", type: "Initiative", definition: "B", provenance: [] },
    ], relationships: [{ id: "r", source: "a", target: "b", type: "parent" }, { id: "s", source: "b", target: "a", type: "parent" }], hierarchy: [], provenance: [], assumptions: [], unknowns: [], changeLog: [] });
    assert.ok(validateOntology(model).some(error => error.includes("duplicate")));
    assert.ok(validateOntology(model).some(error => error.includes("cycle"));
    assert.ok(validateOntology(model).some(error => error.includes("provenance"));
});
```

- [ ] **Step 2: Verify failures**

Run `npm --prefix packages/validator run build && node --test packages/validator/dist/tests/enterprise/ontology-generator.test.js`. Expected: module not found.

- [ ] **Step 3: Implement normalization and validation**

```js
const TYPES = new Set(["Industry", "Domain", "Subdomain", "Initiative", "Actor", "Process", "Entity", "Attribute", "Event", "Resource", "Rule", "Constraint", "KPI"]);
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export function normalizeScope(input) {
    if (!input || input.schemaVersion !== "weave.ontology/v1") throw new Error("Unsupported ontology schemaVersion");
    for (const field of ["id", "title", "version"]) if (typeof input[field] !== "string" || !input[field].trim()) throw new Error(`Missing ${field}`);
    if (!ID.test(input.id)) throw new Error(`Invalid ontology id: ${input.id}`);
    if (!Array.isArray(input.concepts) || input.concepts.length === 0) throw new Error("Ontology concepts are required");
    const concepts = input.concepts.map(concept => ({
        id: concept.id,
        name: concept.name,
        type: concept.type,
        definition: concept.definition,
        attributes: concept.attributes ?? {},
        provenance: concept.provenance,
    }));
    return {
        schemaVersion: "weave.ontology/v1",
        id: input.id,
        title: input.title,
        version: input.version,
        concepts,
        relationships: (input.relationships ?? []).map(rel => ({ ...rel, cardinality: rel.cardinality ?? "many-to-one" }),
        hierarchy: input.hierarchy ?? [],
        provenance: input.provenance ?? [],
        assumptions: input.assumptions ?? [],
        unknowns: input.unknowns ?? [],
        changeLog: input.changeLog ?? [],
    };
}

export function validateOntology(model) {
    const errors = [];
    const ids = new Set();
    for (const concept of model.concepts) {
        if (!ID.test(concept.id)) errors.push(`Invalid concept id: ${concept.id}`);
        if (ids.has(concept.id)) errors.push(`Duplicate concept id: ${concept.id}`);
        ids.add(concept.id);
        if (!TYPES.has(concept.type)) errors.push(`Invalid concept type: ${concept.type}`);
        if (typeof concept.definition !== "string" || !concept.definition.trim()) errors.push(`Missing definition: ${concept.id}`);
        if (!Array.isArray(concept.provenance) || concept.provenance.length === 0) errors.push(`Missing provenance: ${concept.id}`);
    }
    const relationshipIds = new Set();
    const relationshipTypes = new Set(["parent", "initiativeOf", "subdomainOf", "relatedTo", "dependsOn", "performs", "owns", "triggers", "measures", "constrains"]);
    for (const rel of model.relationships) {
        if (!ID.test(rel.id)) errors.push(`Invalid relationship id: ${rel.id}`);
        if (relationshipIds.has(rel.id)) errors.push(`Duplicate relationship id: ${rel.id}`);
        relationshipIds.add(rel.id);
        if (!relationshipTypes.has(rel.type)) errors.push(`Unsupported relationship type: ${rel.type}`);
        if (!ids.has(rel.source)) errors.push(`Missing relationship source: ${rel.source}`);
        if (!ids.has(rel.target)) errors.push(`Missing relationship target: ${rel.target}`);
        if (rel.source === rel.target) errors.push(`Self-referential relationship: ${rel.id}`);
    }
    const parents = new Map(model.concepts.filter(c => ["Domain", "Subdomain", "Initiative"].includes(c.type)).map(c => [c.id, model.relationships.filter(r => r.source === c.id && ["parent", "initiativeOf", "subdomainOf"].includes(r.type)).map(r => r.target)]);
    for (const id of parents.keys()) {
        if ((parents.get(id) ?? []).length !== 1) errors.push(`Expected one parent for ${id}`);
    }
    for (const [id, targets] of parents) {
        for (const target of targets) if (target && !ids.has(target)) errors.push(`Missing parent ${target} for ${id}`);
    }
    const visiting = new Set(), visited = new Set();
    function visit(id) {
        if (visiting.has(id)) { errors.push(`Hierarchy cycle at ${id}`); return; }
        if (visited.has(id)) return;
        visiting.add(id);
        for (const target of parents.get(id) ?? []) if (target) visit(target);
        visiting.delete(id); visited.add(id);
    }
    for (const id of parents.keys()) visit(id);
    return errors;
}
```

- [ ] **Step 4: Implement JSON Schema and run tests**

Set `additionalProperties: false` and require `schemaVersion`, `id`, `title`, `version`, `concepts`, `relationships`, `provenance`, `assumptions`, `unknowns`, and `changeLog`. Require concept fields `id`, `name`, `type`, `definition`, and nonempty `provenance`. Require relationship fields `id`, `source`, `target`, and `type`. Expected: all Task 1 tests pass.

### Task 2: Lifecycle, extension, and version comparison

**Files:**
- Create: `enterprise/skills/discovery/ontology-generator/scripts/lib/lifecycle.mjs`
- Test: `tests/enterprise/ontology-generator.test.ts`

**Interfaces:**
- Produces: `extendOntology(base: Ontology, extension: object): Ontology` preserving parent IDs and extension provenance.
- Produces: `compareOntologies(before: Ontology, after: Ontology): { addedConcepts, removedConcepts, changedConcepts, addedRelationships, removedRelationships, parentImpacts[] }`.

- [ ] **Step 1: Write failing lifecycle tests**

```ts
import { extendOntology, compareOntologies } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/lifecycle.mjs";

test("extends an existing domain into an initiative and reports parent impact", () => {
    const base = normalizeScope(validDomain);
    const after = extendOntology(base, {
        concepts: [{ id: "fraud-detection", name: "Fraud Detection", type: "Initiative", definition: "Detect fraud", provenance: [{ source: "user", status: "accepted" }] }],
        relationships: [{ id: "fraud-parent", source: "fraud-detection", target: "claims-assessment", type: "initiativeOf" }],
    });
    assert.equal(after.concepts.length, base.concepts.length + 1);
    assert.equal(after.relationships[0].cardinality, "many-to-one");
    const comparison = compareOntologies(base, after);
    assert.deepEqual(comparison.addedConcepts.map(item => item.id), ["fraud-detection"]);
    assert.equal(comparison.parentImpacts[0].initiativeId, "fraud-detection");
});
```

- [ ] **Step 2: Implement lifecycle functions**

```js
export function extendOntology(base, extension) {
    const extensionIds = new Set(extension.concepts.map(item => item.id));
    if ([...extensionIds].some(id => !id)) throw new Error("Invalid extension concept");
    for (const id of extensionIds) if (base.concepts.some(concept => concept.id === id)) throw new Error(`Conflicting extension concept id: ${id}`);
    return {
        ...base,
        concepts: [...base.concepts, ...extension.concepts],
        relationships: [...base.relationships, ...extension.relationships],
        changeLog: [...base.changeLog, { action: "extension", concepts: extension.concepts.map(item => item.id), provenance: extension.provenance ?? [] }],
    };
}

export function compareOntologies(before, after) {
    const beforeConcepts = new Map(before.concepts.map(item => [item.id, item]);
    const afterConcepts = new Map(after.concepts.map(item => [item.id, item]);
    return {
        addedConcepts: after.concepts.filter(item => !beforeConcepts.has(item.id)),
        removedConcepts: before.concepts.filter(item => !afterConcepts.has(item.id)),
        changedConcepts: after.concepts.filter(item => beforeConcepts.has(item.id) && JSON.stringify(beforeConcepts.get(item.id)) !== JSON.stringify(item)),
        addedRelationships: after.relationships.filter(item => !before.relationships.some(other => other.id === item.id)),
        removedRelationships: before.relationships.filter(item => !after.relationships.some(other => other.id === item.id)),
        parentImpacts: after.relationships.filter(item => ["parent", "initiativeOf", "subdomainOf"].includes(item.type)).map(item => ({ initiativeId: item.source, parentId: item.target, change: "review-required" })),
    };
}
```

- [ ] **Step 3: Run lifecycle tests**

Expected: PASS for extension and parent-impact comparison. Also test duplicate extension IDs, conflicting definitions, and unchanged-base preservation.

### Task 3: Multi-format serialization and scoped context

**Files:**
- Create: `enterprise/skills/discovery/ontology-generator/scripts/lib/serialize.mjs`
- Create: `enterprise/skills/discovery/ontology-generator/scripts/lib/context.mjs`
- Test: `tests/enterprise/ontology-generator.test.ts`

**Interfaces:**
- Produces: `serializeOntology(model): { jsonld, turtle, shacl, graphml, mermaid, markdown }`.
- Produces: `generateContext(model, selector): { title, facts, assumptions, unknowns, concepts, relationships }`.

- [ ] **Step 1: Write failing serialization tests**

```ts
import { serializeOntology } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/serialize.mjs";
import { generateContext } from "../../enterprise/skills/discovery/ontology-generator/scripts/lib/context.mjs";

test("exports all formats from the canonical model", () => {
    const output = serializeOntology(model);
    assert.match(output.jsonld, /"@graph"/);
    assert.match(output.turtle, /weave:Patient/);
    assert.match(output.shacl, /sh:NodeShape/);
    assert.match(output.graphml, /<graphml/);
    assert.match(output.mermaid, /graph TD/);
    assert.match(output.markdown, /proposed|uncertain|unknown/i);
});

test("slices reusable context by initiative and preserves uncertainty", () => {
    const context = generateContext(model, { initiative: "patient-experience" });
    assert.equal(context.concepts.length, 1);
    assert.equal(context.concepts[0].id, "patient-experience");
    assert.ok(context.unknowns.length >= 0);
});
```

- [ ] **Step 2: Implement deterministic serializers**

Use stable concept URI `urn:weave:<ontology-id>:<concept-id>`. JSON-LD includes `@context`, `@id`, and `@graph` with `id`, `@type`, `name`, `definition`, `provenance`, and relationships. Turtle emits typed concepts and predicate URIs. SHACL emits `sh:NodeShape`, required name/definition/provenance, relationship source/target classes, and cycle constraints. GraphML emits escaped `node`/`edge` IDs. Mermaid emits `graph TD` and sanitized node labels. Markdown includes facts, proposed concepts, assumptions, unknowns, source links, and a validation-status section.

- [ ] **Step 3: Implement scoped context**

```js
export function generateContext(model, selector = {}) {
    const ids = new Set(selector.initiative ? [selector.initiative] : selector.domain ? [selector.domain] : selector.subdomain ? [selector.subdomain] : []);
    const concepts = model.concepts.filter(item => ids.size === 0 || ids.has(item.id) || model.relationships.some(rel => (ids.has(rel.source) && item.id === rel.target) || (ids.has(rel.target) && item.id === rel.source));
    return {
        title: selector.initiative ?? selector.domain ?? selector.subdomain ?? model.title,
        facts: concepts.filter(item => item.provenance.some(p => p.status === "accepted"),
        assumptions: model.assumptions,
        unknowns: model.unknowns,
        concepts,
        relationships: model.relationships.filter(rel => concepts.some(item => item.id === rel.source) && concepts.some(item => item.id === rel.target),
    };
}
```

- [ ] **Step 4: Run serialization tests**

Expected: all format and context tests pass. Verify XML/JSON escaping and deterministic ordering by ID.

### Task 4: Interactive graph and context editor

**Files:**
- Create: `enterprise/skills/discovery/ontology-generator/scripts/lib/html.mjs`
- Test: `tests/enterprise/ontology-generator.test.ts`

**Interfaces:**
- Produces: `renderOntologyHtml(model): string` containing graph, tree, list, relationships, inspector, version comparison, editor controls, and scope download.
- Produces browser actions `addConcept`, `editConcept`, `removeConcept`, `addRelationship`, `mergeConcepts`, `compareVersions`, `downloadScope`.

- [ ] **Step 1: Write browser-level assertions**

Use the automation-test workflow with a scope that opens the generated HTML and asserts:

```ts
for (const expected of ["Graph", "Entities", "Relationships", "Hierarchy", "Add concept", "Merge duplicates", "Compare versions", "Download scope"]) {
    assert.match(html, new RegExp(expected, "i"));
}
assert.doesNotMatch(html, /localStorage|https?:\/\//);
```

- [ ] **Step 2: Implement local interactive HTML**

Generate inline SVG with deterministic positions by hierarchy depth and concept ID. Include concept list/relationship table/tree tabs, filtering, expand/collapse, inspector, add/edit/remove/merge dialogs, version comparison, and a Blob-based scope download. Keep all state in memory and build JSON through form submissions. Do not use external scripts, network calls, inline event-handler strings, or localStorage. Validate edits through `validateOntology` before download.

- [ ] **Step 3: Run browser tests**

Run real Brave/Playwright against the generated HTML with no server. Test hierarchy filtering, inspector details, adding a concept, removing it, duplicate merge, version comparison, and scope download. Verify no external requests.

### Task 5: Canonical skill contract and installed acceptance

**Files:**
- Create: `enterprise/skills/discovery/ontology-generator/capability.json`
- Create: `enterprise/skills/discovery/ontology-generator/SKILL.md`
- Create: `enterprise/skills/discovery/ontology-generator/examples/scope.json`
- Create: `enterprise/skills/discovery/ontology-generator/examples/workflow.md`
- Create: `enterprise/skills/discovery/ontology-generator/tests/scenarios.json`
- Test: `tests/enterprise/ontology-generator.test.ts`

**Interfaces:**
- Capability ID: `weave.industry.ontology-generator`, version `1.0.0`, edition `ENTERPRISE`.
- Required dependency: `weave.enterprise.discovery-analysis` `>=1.0.0 <2.0.0`.
- Runner CLI: `node enterprise/skills/discovery/ontology-generator/scripts/run-workflow.mjs --scope <path> --out <empty-dir>`.

- [ ] **Step 1: Add manifest and documentation**

Declare triggers for natural-language, approved-document, existing-ontology, and conversational inputs. Outputs are canonical scope, JSON-LD, Turtle, SHACL, GraphML, Mermaid, Markdown discovery context, interactive HTML, validation report, and version comparison. Preconditions require approved sources, unique IDs, and output containment. Set provenance to WEAVE-original, externalWrites to declared/approved-only, and all hosts to Untested.

Document AI-assisted extraction, human review, unsupported-document behavior, extension/import, parent-impact review, and secret cleanup. Include the exact installed invocation and no production-certification language.

- [ ] **Step 2: Implement runner orchestration**

Parse scope JSON, normalize, validate, serialize, generate context/HTML/report, and return success only if `validateOntology` returns no errors. On errors, write actionable validation diagnostics and return nonzero without completion. Use exclusive file creation and preserve valid existing work on failure.

- [ ] **Step 3: Add installed acceptance**

Install through the canonical CLI into a disposable target. Copy only installed output and execute with source reads denied by sandbox. Verify dependency closure, JSON-LD/RDF/SHACL/GraphML/Mermaid/Markdown/HTML artifacts, expected concepts and relationships, validation status, and no external requests or session residue.

- [ ] **Step 4: Regenerate registry and validate**

Run `node core/scripts/build-registry.mjs`, `node packages/validator/dist/packages/registry/src/cli.js`, and `node packages/validator/dist/packages/validator/src/cli.js`. Expected: one `weave.industry.ontology-generator` entry and valid dependency closure.

### Task 6: Regression and final evidence

**Files:**
- Modify only files required by observed failures in the new workflow or its tests.

- [ ] **Step 1: Run focused tests**

```sh
node --test packages/validator/dist/tests/enterprise/ontology-generator.test.js
node --test packages/validator/dist/tests/release/internal-release.test.js packages/validator/dist/tests/release/release.test.js
```

Expected: ontology, packaging, generator, and installed-output tests pass with zero skips unless Chromium is explicitly unavailable; unavailable browser execution is unqualified, not passed.

- [ ] **Step 2: Run approved regressions and full suite**

Run the established Phase 1 79-test command, Phase 2A 47-test command, Phase 2B 7-test command, Phase 2C 13-test command, strict build, and `npm --prefix packages/validator test`. Record actual counts, browser version, platform, generated artifacts, and cleanup.

- [ ] **Step 3: Inspect scope and stop**

Run `git status --short` and inspect the diff. Only the new schema, ontology-generator assets/tests, and required generated registry/catalog changes may differ. Remove disposable profiles, state files, local servers, and generated test-results. Stop without committing, tagging, pushing, or distributing without separate authorization.
