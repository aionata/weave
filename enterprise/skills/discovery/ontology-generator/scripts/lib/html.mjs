import { validateOntology, normalizedName } from "./validation.mjs";
import { assertNoSecrets, inspect, sensitiveKey, SENSITIVE_KEY_PARTS, SENSITIVE_VALUE } from "./safety.mjs";

const CONCEPT_TYPES = ["Industry", "Domain", "Subdomain", "Initiative", "Actor", "Process", "Entity", "Attribute", "Event", "Resource", "Rule", "Constraint", "KPI"];
const RELATIONSHIP_TYPES = ["parent", "initiativeOf", "subdomainOf", "relatedTo", "dependsOn", "performs", "owns", "triggers", "measures", "constrains"];
const CARDINALITIES = ["one-to-one", "one-to-many", "many-to-one", "many-to-many"];
const KNOWLEDGE_CLASSIFICATIONS = ["industry-standard", "organization-specific", "assumption", "unknown"];
const REVIEW_STATUSES = ["proposed", "accepted", "rejected"];

function escapeHtml(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function parentEntries(model) {
    const entries = [
        ...model.relationships.filter(item => ["parent", "initiativeOf", "subdomainOf"].includes(item.type)).map(item => ({ parent: item.target, child: item.source })),
        ...model.hierarchy,
    ];
    const seen = new Set();
    return entries.filter(item => {
        const key = `${item.parent}\n${item.child}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function hierarchyDepths(model) {
    const parents = new Map(model.concepts.map(item => [item.id, []]));
    for (const item of parentEntries(model)) {
        if (parents.has(item.child) && parents.has(item.parent)) parents.get(item.child).push(item.parent);
    }
    for (const targets of parents.values()) targets.sort();
    const depths = new Map();
    function depth(id, visiting = new Set()) {
        if (depths.has(id)) return depths.get(id);
        if (visiting.has(id)) return 0;
        visiting.add(id);
        const targets = parents.get(id) ?? [];
        const value = targets.length ? Math.max(...targets.map(parent => depth(parent, visiting))) + 1 : 0;
        visiting.delete(id);
        depths.set(id, value);
        return value;
    }
    for (const id of [...parents.keys()].sort()) depth(id);
    return depths;
}

function graphRelationships(model) {
    return [
        ...model.relationships,
        ...model.hierarchy.map(item => ({ id: `hierarchy:${item.child}:${item.parent}`, source: item.child, target: item.parent, type: "parent" })),
    ].sort((a, b) => a.id.localeCompare(b.id));
}

function nodeNameText(name) {
    const lines = [];
    let current = "";
    for (const word of String(name).trim().split(/\s+/)) {
        const candidate = current ? `${current} ${word}` : word;
        if (current && candidate.length > 20) { lines.push(current); current = word; }
        else current = candidate;
    }
    if (current) lines.push(current);
    const first = (lines[0] ?? "").slice(0, 20);
    const remainder = lines.slice(1).join(" ");
    const second = remainder.length > 20 ? `${remainder.slice(0, 19)}…` : remainder;
    if (!second) return `<text class="node-name" text-anchor="middle" y="-4">${escapeHtml(first)}</text>`;
    return `<text class="node-name" text-anchor="middle"><tspan x="0" y="-13">${escapeHtml(first)}</tspan><tspan x="0" y="4">${escapeHtml(second)}</tspan></text>`;
}

function graphSvg(model) {
    const depths = hierarchyDepths(model);
    const levels = new Map();
    for (const concept of [...model.concepts].sort((a, b) => a.id.localeCompare(b.id))) {
        const depth = depths.get(concept.id) ?? 0;
        if (!levels.has(depth)) levels.set(depth, []);
        levels.get(depth).push(concept);
    }
    const positions = new Map();
    let width = 640;
    for (const [depth, concepts] of [...levels.entries()].sort((a, b) => a[0] - b[0])) {
        width = Math.max(width, concepts.length * 190 + 40);
        concepts.forEach((concept, index) => positions.set(concept.id, { x: 105 + index * 190, y: 70 + depth * 145 }));
    }
    const height = Math.max(420, (Math.max(0, ...depths.values()) + 1) * 145 + 50);
    const edges = graphRelationships(model).filter(item => positions.has(item.source) && positions.has(item.target)).map(item => {
        const source = positions.get(item.source);
        const target = positions.get(item.target);
        return `<g class="graph-edge"><line x1="${source.x}" y1="${source.y}" x2="${target.x}" y2="${target.y}" marker-end="url(#arrow)"/><text x="${(source.x + target.x) / 2}" y="${(source.y + target.y) / 2 - 5}">${escapeHtml(item.type)}</text></g>`;
    }).join("");
    const nodes = [...model.concepts].sort((a, b) => a.id.localeCompare(b.id)).map(concept => {
        const point = positions.get(concept.id);
        const filter = `${concept.id} ${concept.name} ${concept.type}`;
        return `<g class="graph-node filterable" data-concept-id="${escapeHtml(concept.id)}" data-filter="${escapeHtml(filter.toLowerCase())}" transform="translate(${point.x},${point.y})" role="button" tabindex="0" aria-label="Inspect ${escapeHtml(concept.name)}"><title>${escapeHtml(concept.name)}</title><rect x="-82" y="-34" width="164" height="68" rx="8"/>${nodeNameText(concept.name)}<text class="node-type" text-anchor="middle" y="23">${escapeHtml(concept.type)}</text></g>`;
    }).join("");
    return `<svg id="graph" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Ontology graph"><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>${edges}${nodes}</svg>`;
}

function entitiesMarkup(model) {
    return `<table><thead><tr><th>Name</th><th>ID</th><th>Type</th><th>Review</th></tr></thead><tbody>${[...model.concepts].sort((a, b) => a.id.localeCompare(b.id)).map(concept => {
        const statuses = [...new Set(concept.provenance.map(item => item.status))].join(", ");
        const filter = `${concept.id} ${concept.name} ${concept.type}`.toLowerCase();
        return `<tr class="filterable" data-filter="${escapeHtml(filter)}"><td><button type="button" class="entity-select link-button" data-concept-id="${escapeHtml(concept.id)}">${escapeHtml(concept.name)}</button></td><td><code>${escapeHtml(concept.id)}</code></td><td>${escapeHtml(concept.type)}</td><td>${escapeHtml(statuses)}</td></tr>`;
    }).join("")}</tbody></table>`;
}

function relationshipsMarkup(model) {
    return `<table><thead><tr><th>ID</th><th>Source</th><th>Predicate</th><th>Target</th><th>Cardinality</th><th>Actions</th></tr></thead><tbody>${[...model.relationships].sort((a, b) => a.id.localeCompare(b.id)).map(item => `<tr data-relationship-id="${escapeHtml(item.id)}"><td><code>${escapeHtml(item.id)}</code></td><td><code>${escapeHtml(item.source)}</code></td><td>${escapeHtml(item.type)}</td><td><code>${escapeHtml(item.target)}</code></td><td>${escapeHtml(item.cardinality ?? "many-to-one")}</td><td><div class="button-row"><button type="button" class="link-button relationship-edit" data-relationship-id="${escapeHtml(item.id)}">Edit relationship</button><button type="button" class="link-button relationship-remove" data-relationship-id="${escapeHtml(item.id)}">Remove relationship</button></div></td></tr>`).join("")}</tbody></table>`;
}

function treeMarkup(model) {
    const concepts = new Map(model.concepts.map(item => [item.id, item]));
    const children = new Map();
    const childIds = new Set();
    for (const item of parentEntries(model)) {
        if (!concepts.has(item.parent) || !concepts.has(item.child)) continue;
        if (!children.has(item.parent)) children.set(item.parent, []);
        children.get(item.parent).push(item.child);
        childIds.add(item.child);
    }
    for (const ids of children.values()) ids.sort();
    function node(id, ancestors = new Set()) {
        const concept = concepts.get(id);
        if (!concept) return "";
        const nextAncestors = new Set(ancestors).add(id);
        const nested = (children.get(id) ?? []).filter(child => !nextAncestors.has(child)).map(child => node(child, nextAncestors)).join("");
        const filter = `${concept.id} ${concept.name} ${concept.type}`.toLowerCase();
        return `<li><details class="tree-item filterable" data-concept-id="${escapeHtml(id)}" data-filter="${escapeHtml(filter)}" open><summary>${escapeHtml(concept.name)} <code>${escapeHtml(id)}</code></summary>${nested ? `<ul>${nested}</ul>` : ""}</details></li>`;
    }
    const roots = [...concepts.keys()].filter(id => !childIds.has(id)).sort();
    const visited = new Set();
    function visit(id) {
        if (visited.has(id)) return "";
        visited.add(id);
        for (const child of children.get(id) ?? []) visit(child);
        return node(id);
    }
    const items = [...roots, ...[...concepts.keys()].sort()].map(visit).join("");
    return `<ul class="tree-root">${items}</ul>`;
}

function jsonList(values) {
    if (!Array.isArray(values)) return `<pre>${escapeHtml(JSON.stringify(values, null, 2))}</pre>`;
    return values.length ? `<ul>${values.map(item => `<li>${escapeHtml(typeof item === "string" ? item : JSON.stringify(item))}</li>`).join("")}</ul>` : "<p>None recorded.</p>";
}

function inspectorMarkup(model, selectedId) {
    const concept = model.concepts.find(item => item.id === selectedId);
    if (!concept) return "<p>Select a concept to inspect its definition, attributes, provenance, and scope uncertainty.</p>";
    return `<h2>${escapeHtml(concept.name)}</h2><p><code>${escapeHtml(concept.id)}</code> · ${escapeHtml(concept.type)}</p><h3>Definition</h3><p>${escapeHtml(concept.definition)}</p><h3>Attributes</h3><pre>${escapeHtml(JSON.stringify(concept.attributes ?? {}, null, 2))}</pre><h3>Knowledge classification</h3><p>${escapeHtml(concept.knowledgeType)}</p><h3>Concept review</h3>${jsonList(concept.review)}<h3>Provenance</h3>${jsonList(concept.provenance)}<h3>Model provenance</h3>${jsonList(model.provenance)}<h3>Model review</h3>${jsonList(model.review)}<h3>Scope assumptions</h3>${jsonList(model.assumptions)}<h3>Scope unknowns</h3>${jsonList(model.unknowns)}<div class="button-row"><button type="button" id="edit-selected">Edit concept</button><button type="button" id="remove-selected" class="danger">Remove concept</button></div>`;
}

function conceptOptions(model, selected = "") {
    return [...model.concepts].sort((a, b) => a.id.localeCompare(b.id)).map(item => `<option value="${escapeHtml(item.id)}"${item.id === selected ? " selected" : ""}>${escapeHtml(item.name)} (${escapeHtml(item.id)})</option>`).join("");
}

function deepEqual(left, right) {
    if (left === right) return true;
    if (!left || !right || typeof left !== "object" || typeof right !== "object" || Array.isArray(left) !== Array.isArray(right)) return false;
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    return leftKeys.length === rightKeys.length && leftKeys.every((key, index) => key === rightKeys[index] && deepEqual(left[key], right[key]));
}

function compareModels(before, after) {
    const beforeConcepts = new Map(before.concepts.map(item => [item.id, item]));
    const afterConcepts = new Map(after.concepts.map(item => [item.id, item]));
    const beforeRelationships = new Map(before.relationships.map(item => [item.id, item]));
    const afterRelationships = new Map(after.relationships.map(item => [item.id, item]));
    return {
        addedConcepts: after.concepts.filter(item => !beforeConcepts.has(item.id)),
        removedConcepts: before.concepts.filter(item => !afterConcepts.has(item.id)),
        changedConcepts: after.concepts.filter(item => beforeConcepts.has(item.id) && !deepEqual(beforeConcepts.get(item.id), item)),
        addedRelationships: after.relationships.filter(item => !beforeRelationships.has(item.id)),
        removedRelationships: before.relationships.filter(item => !afterRelationships.has(item.id)),
        changedRelationships: after.relationships.filter(item => beforeRelationships.has(item.id) && !deepEqual(beforeRelationships.get(item.id), item)),
        addedHierarchy: after.hierarchy.filter(item => !before.hierarchy.some(other => deepEqual(item, other))),
        removedHierarchy: before.hierarchy.filter(item => !after.hierarchy.some(other => deepEqual(item, other))),
    };
}

function comparisonMarkup(comparison) {
    const ids = values => values.length ? values.map(item => item.id).join(", ") : "None";
    const conceptAndRelationshipChanges = ["Concepts", "Relationships"].map(kind => {
        const suffix = kind === "Concepts" ? "Concepts" : "Relationships";
        return ["added", "removed", "changed"].map(action => {
            const label = `${action[0].toUpperCase()}${action.slice(1)} ${kind.toLowerCase()}`;
            return `<p><strong>${label}:</strong> ${escapeHtml(ids(comparison[`${action}${suffix}`]))}</p>`;
        }).join("");
    }).join("");
    const hierarchyChanges = ["added", "removed"].map(action => {
        const edges = comparison[`${action}Hierarchy`];
        const value = edges.length ? edges.map(item => `${item.parent} -> ${item.child}`).join(", ") : "None";
        const label = `${action[0].toUpperCase()}${action.slice(1)} hierarchy`;
        return `<p><strong>${label}:</strong> ${escapeHtml(value)}</p>`;
    }).join("");
    return conceptAndRelationshipChanges + hierarchyChanges;
}

const sharedBrowserFunctions = [
    escapeHtml, parentEntries, hierarchyDepths, graphRelationships, nodeNameText, graphSvg,
    entitiesMarkup, relationshipsMarkup, treeMarkup, jsonList, inspectorMarkup,
    conceptOptions, deepEqual, compareModels, comparisonMarkup,
    sensitiveKey, inspect, assertNoSecrets,
].map(fn => fn.toString()).join("\n");

const browserValidation = `
const TYPES = new Set(${JSON.stringify(CONCEPT_TYPES)});
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const RELATIONSHIP_TYPES = new Set(${JSON.stringify(RELATIONSHIP_TYPES)});
const PARENT_TYPES = new Set(["parent", "initiativeOf", "subdomainOf"]);
const CARDINALITIES = new Set(${JSON.stringify(CARDINALITIES)});
const PROVENANCE_STATUSES = new Set(["proposed", "accepted", "rejected"]);
const SENSITIVE_KEY_PARTS = new Set(${JSON.stringify([...SENSITIVE_KEY_PARTS])});
const SENSITIVE_VALUE = [${SENSITIVE_VALUE.map(pattern => pattern.toString()).join(",")}];
const KNOWLEDGE_TYPES = new Set(["industry-standard", "organization-specific", "assumption", "unknown"]);
const DIRECTION_RULES = new Map([
    ["parent", new Map([["Industry", ["Industry"]], ["Domain", ["Industry"]], ["Subdomain", ["Domain"]], ["Initiative", ["Domain", "Subdomain"]]])],
    ["initiativeOf", new Map([["Initiative", ["Domain", "Subdomain"]]])],
    ["subdomainOf", new Map([["Subdomain", ["Domain"]]])],
    ["performs", new Map([["Actor", ["Process"]]])],
    ["owns", new Map([["Actor", ["Resource"]]])],
    ["triggers", new Map([["Event", ["Process"]]])],
    ["measures", new Map([["KPI", ["Process", "Initiative"]]])],
    ["constrains", new Map([["Rule", ["Process", "Entity", "Initiative"]], ["Constraint", ["Process", "Entity", "Initiative"]]])],
]);
function hasValidDirection(type, sourceType, targetType) {
    const sourceRules = DIRECTION_RULES.get(type);
    return !sourceRules || (sourceRules.get(sourceType) ?? []).includes(targetType);
}
function validateProvenanceEntries(entries, ownerId, errors) {
    for (const [index, entry] of entries.entries()) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) { errors.push(\`invalid provenance entry: \${ownerId}[\${index}]\`); continue; }
        if (typeof entry.source !== "string" || !entry.source.trim()) errors.push(\`missing provenance source: \${ownerId}[\${index}]\`);
        if (!PROVENANCE_STATUSES.has(entry.status)) errors.push(\`invalid provenance status: \${ownerId}[\${index}]\`);
    }
}
${normalizedName.toString()}
${validateOntology.toString()}
`;

function safeJson(value) {
    return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

function selectOptions(values) {
    return values.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("");
}

export function renderOntologyHtml(model) {
    assertNoSecrets(model);
    const title = `${model.title} ontology`;
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
:root { color-scheme: light; --ink: #17233c; --muted: #5d6880; --paper: #f7f9fc; --surface: #ffffff; --line: #d9e0ec; --accent: #4056a1; --accent-soft: #e9edfa; --danger: #a33b46; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 15px/1.5 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
button, input, select, textarea { font: inherit; }
button { border: 1px solid var(--line); border-radius: 6px; background: var(--surface); color: var(--ink); padding: .55rem .8rem; cursor: pointer; }
button:hover { border-color: var(--accent); }
button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, summary:focus-visible, [tabindex]:focus-visible { outline: 3px solid #8da2f2; outline-offset: 2px; }
button[type="submit"] { background: var(--accent); border-color: var(--accent); color: white; }
button.danger { color: var(--danger); }
header { padding: 1.5rem 2rem 1rem; background: var(--surface); border-bottom: 1px solid var(--line); }
h1 { margin: 0; font-size: 1.65rem; letter-spacing: -.025em; }
header p { margin: .2rem 0 0; color: var(--muted); }
.toolbar { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; padding: 1rem 2rem; }
.toolbar input { flex: 1 1 16rem; min-width: 10rem; }
input, select, textarea { width: 100%; border: 1px solid #bcc6d8; border-radius: 5px; background: white; color: var(--ink); padding: .55rem; }
label { display: grid; gap: .3rem; margin: .75rem 0; font-weight: 600; }
textarea { min-height: 6rem; resize: vertical; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: .88rem; }
.workspace { display: grid; grid-template-columns: minmax(0, 1fr) minmax(16rem, 23rem); gap: 1rem; padding: 0 2rem 1rem; }
.main-panel, #inspector { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; min-width: 0; }
.tabs { display: flex; gap: 0; overflow-x: auto; border-bottom: 1px solid var(--line); }
.tabs button { border: 0; border-bottom: 3px solid transparent; border-radius: 0; background: transparent; }
.tabs button[aria-selected="true"] { border-bottom-color: var(--accent); color: var(--accent); font-weight: 700; }
.view { padding: 1rem; overflow: auto; min-height: 30rem; }
#panel-graph { background: #fbfcff; }
#graph { max-width: none; }
.graph-edge line { stroke: #9aa8c2; stroke-width: 1.5; }
.graph-edge text { fill: var(--muted); font-size: 11px; text-anchor: middle; }
#arrow path { fill: #9aa8c2; }
.graph-node { cursor: pointer; }
.graph-node rect { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.5; }
.graph-node:hover rect, .graph-node:focus rect { fill: #dce4ff; stroke-width: 2.5; }
.node-name { fill: var(--ink); font-size: 13px; font-weight: 700; pointer-events: none; }
.node-type { fill: var(--muted); font-size: 11px; pointer-events: none; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: .65rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
th { color: var(--muted); font-size: .85rem; }
code, pre { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; background: var(--paper); padding: .75rem; border-radius: 6px; }
.link-button { padding: 0; border: 0; color: var(--accent); text-decoration: underline; }
#inspector { padding: 1rem 1.2rem; max-height: 42rem; overflow: auto; }
#inspector h2 { margin-top: 0; }
#inspector h3 { margin: 1rem 0 .25rem; font-size: .9rem; color: var(--muted); }
#inspector p, #inspector li { overflow-wrap: anywhere; }
.tree-root, .tree-root ul { list-style: none; padding-left: 1.2rem; }
.tree-root { padding-left: 0; }
.tree-item { margin: .3rem 0; }
.tree-item summary { cursor: pointer; padding: .25rem; }
#validation-status { margin: 0 2rem 2rem; padding: .8rem 1rem; border-left: 4px solid #39836d; background: #edf8f4; white-space: pre-wrap; }
#validation-status[data-valid="false"] { border-left-color: var(--danger); background: #fff1f2; }
.button-row { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }
dialog { width: min(38rem, calc(100% - 2rem)); max-height: 90vh; border: 1px solid var(--line); border-radius: 10px; padding: 1.25rem; color: var(--ink); }
dialog::backdrop { background: rgb(23 35 60 / 45%); }
dialog h2 { margin-top: 0; }
.error { color: var(--danger); white-space: pre-wrap; }
[hidden] { display: none !important; }
@media (max-width: 850px) { .workspace { grid-template-columns: 1fr; } #inspector { max-height: none; } header, .toolbar { padding-left: 1rem; padding-right: 1rem; } .workspace { padding: 0 1rem 1rem; } #validation-status { margin: 0 1rem 1rem; } }
</style>
</head>
<body>
<header><h1>${escapeHtml(title)}</h1><p>Version ${escapeHtml(model.version)} · <code>${escapeHtml(model.id)}</code> · local, in-memory editor</p></header>
<div class="toolbar">
<input id="concept-filter" type="search" placeholder="Filter by name, ID, or type" aria-label="Filter concepts">
<button type="button" id="add-concept">Add concept</button>
<button type="button" id="add-relationship">Add relationship</button>
<button type="button" id="merge-duplicates">Merge duplicates</button>
<button type="button" id="compare-versions">Compare versions</button>
<button type="button" id="download-scope">Download scope</button>
</div>
<div class="workspace">
<main class="main-panel">
<div class="tabs" role="tablist" aria-label="Ontology views">
<button type="button" role="tab" data-tab="graph" aria-selected="true">Graph</button>
<button type="button" role="tab" data-tab="entities" aria-selected="false">Entities</button>
<button type="button" role="tab" data-tab="relationships" aria-selected="false">Relationships</button>
<button type="button" role="tab" data-tab="hierarchy" aria-selected="false">Hierarchy</button>
</div>
<section class="view" id="panel-graph" role="tabpanel">${graphSvg(model)}</section>
<section class="view" id="panel-entities" role="tabpanel" hidden><div id="entity-list">${entitiesMarkup(model)}</div></section>
<section class="view" id="panel-relationships" role="tabpanel" hidden><div id="relationship-list">${relationshipsMarkup(model)}</div></section>
<section class="view" id="panel-hierarchy" role="tabpanel" hidden><div id="hierarchy-tree">${treeMarkup(model)}</div><p>Select a branch summary to expand or collapse it.</p></section>
</main>
<aside id="inspector" aria-label="Concept inspector">${inspectorMarkup(model, null)}</aside>
</div>
<section id="validation-status" role="status" aria-live="polite"></section>

<dialog id="concept-dialog" aria-labelledby="concept-dialog-title">
<h2 id="concept-dialog-title">Add concept</h2>
<form id="concept-form">
<input type="hidden" id="concept-original-id">
<label>Stable ID<input id="concept-id" required pattern="[a-z][a-z0-9]*(-[a-z0-9]+)*" autocomplete="off"></label>
<label>Name<input id="concept-name" required></label>
<label>Type<select id="concept-type">${selectOptions(CONCEPT_TYPES)}</select></label>
<label>Knowledge classification<select id="concept-knowledge-type">${selectOptions(KNOWLEDGE_CLASSIFICATIONS)}</select></label>
<label>Review status<select id="concept-review-status">${selectOptions(REVIEW_STATUSES)}</select></label>
<label>Reviewer<input id="concept-reviewer" autocomplete="off"></label>
<label>Reviewed at<input id="concept-reviewed-at" placeholder="ISO 8601 timestamp" autocomplete="off"></label>
<label>Definition<textarea id="concept-definition" required></textarea></label>
<label>Attributes JSON<textarea id="concept-attributes" required>{}</textarea></label>
<label>Provenance JSON<textarea id="concept-provenance" required>[{"source":"user","status":"proposed"}]</textarea></label>
<p class="error" id="concept-error" role="alert"></p>
<div class="button-row"><button type="submit" id="concept-save">Save concept</button><button type="button" id="concept-cancel">Cancel</button></div>
</form>
</dialog>

<dialog id="remove-dialog" aria-labelledby="remove-title">
<h2 id="remove-title">Remove concept</h2>
<form id="remove-form"><p id="remove-message"></p><input type="hidden" id="remove-id"><p>Connected relationships and hierarchy entries will also be removed.</p><div class="button-row"><button type="submit" id="remove-confirm" class="danger">Remove concept</button><button type="button" id="remove-cancel">Cancel</button></div></form>
</dialog>

<dialog id="relationship-dialog" aria-labelledby="relationship-title">
<h2 id="relationship-title">Add relationship</h2>
<form id="relationship-form">
<input type="hidden" id="relationship-original-id">
<label>Stable ID<input id="relationship-id" required pattern="[a-z][a-z0-9]*(-[a-z0-9]+)*" autocomplete="off"></label>
<label>Source<select id="relationship-source">${conceptOptions(model)}</select></label>
<label>Target<select id="relationship-target">${conceptOptions(model)}</select></label>
<label>Predicate<select id="relationship-type">${selectOptions(RELATIONSHIP_TYPES)}</select></label>
<label>Cardinality<select id="relationship-cardinality">${selectOptions(CARDINALITIES)}</select></label>
<div class="button-row"><button type="submit" id="relationship-save">Save relationship</button><button type="button" id="relationship-cancel">Cancel</button></div>
</form>
</dialog>

<dialog id="merge-dialog" aria-labelledby="merge-title">
<h2 id="merge-title">Merge confirmed duplicates</h2>
<form id="merge-form">
<label>Keep concept<select id="merge-keep">${conceptOptions(model)}</select></label>
<label>Merge and remove<select id="merge-duplicate">${conceptOptions(model)}</select></label>
<p>The retained concept receives unique provenance and non-conflicting attributes. Relationship and hierarchy endpoints move to it. The merged concept is recorded in the change log.</p>
<p class="error" id="merge-error" role="alert"></p>
<div class="button-row"><button type="submit" id="merge-submit">Merge concepts</button><button type="button" id="merge-cancel">Cancel</button></div>
</form>
</dialog>

<dialog id="compare-dialog" aria-labelledby="compare-title">
<h2 id="compare-title">Compare versions</h2>
<form id="compare-form">
<label>Previous version JSON<textarea id="compare-previous" required>${escapeHtml(JSON.stringify(model, null, 2))}</textarea></label>
<p>Current version: ${escapeHtml(model.version)}</p>
<div class="button-row"><button type="submit" id="compare-submit">Compare versions</button><button type="button" id="compare-close">Close</button></div>
</form>
<p class="error" id="compare-error" role="alert"></p>
<div id="comparison-results" aria-live="polite"></div>
</dialog>
<script>
${sharedBrowserFunctions}
${browserValidation}
const initialModel = ${safeJson(model)};
let model = structuredClone(initialModel);
let selectedId = null;
const byId = id => document.getElementById(id);
const dialogs = ["concept", "remove", "relationship", "merge", "compare"];

function validateBrowserOntology(candidate) {
    const errors = validateOntology(candidate);
    try {
        assertNoSecrets(candidate);
    } catch (error) {
        errors.unshift(error.message);
    }
    if (!Array.isArray(candidate.concepts) || candidate.concepts.length === 0) errors.unshift("ontology concepts are required");
    return errors;
}

function renderValidation() {
    const errors = validateBrowserOntology(model);
    const connected = new Set();
    for (const item of model.relationships) { connected.add(item.source); connected.add(item.target); }
    for (const item of model.hierarchy) { connected.add(item.parent); connected.add(item.child); }
    const disconnected = model.concepts.filter(item => !connected.has(item.id)).map(item => item.id).sort();
    byId("validation-status").dataset.valid = String(errors.length === 0);
    byId("validation-status").textContent = [
        errors.length ? "Validation errors:\\n" + errors.join("\\n") : "Valid ontology.",
        disconnected.length ? "Disconnected concepts: " + disconnected.join(", ") + "\\nCorrection: add a relationship or hierarchy parent for each disconnected concept that belongs in this scope." : "",
    ].filter(Boolean).join("\\n\\n");
}

function applyFilter() {
    const query = byId("concept-filter").value.trim().toLowerCase();
    for (const item of document.querySelectorAll(".filterable:not(.tree-item)")) item.toggleAttribute("hidden", Boolean(query) && !item.dataset.filter.includes(query));
    for (const item of document.querySelectorAll(".tree-item")) {
        const matches = item.dataset.filter.includes(query);
        const hasMatchingDescendant = Boolean(query) && [...item.querySelectorAll(".tree-item")].some(child => child.dataset.filter.includes(query));
        item.toggleAttribute("hidden", Boolean(query) && !matches && !hasMatchingDescendant);
        if (hasMatchingDescendant) item.open = true;
    }
}

function render() {
    byId("graph").outerHTML = graphSvg(model);
    byId("entity-list").innerHTML = entitiesMarkup(model);
    byId("relationship-list").innerHTML = relationshipsMarkup(model);
    byId("hierarchy-tree").innerHTML = treeMarkup(model);
    byId("inspector").innerHTML = inspectorMarkup(model, selectedId);
    for (const id of ["relationship-source", "relationship-target", "merge-keep", "merge-duplicate"]) byId(id).innerHTML = conceptOptions(model);
    renderValidation();
    applyFilter();
}

function selectConcept(id) {
    if (!model.concepts.some(item => item.id === id)) return;
    selectedId = id;
    byId("inspector").innerHTML = inspectorMarkup(model, id);
}

function addConcept() {
    byId("concept-form").reset();
    byId("concept-original-id").value = "";
    byId("concept-dialog-title").textContent = "Add concept";
    byId("concept-knowledge-type").value = "organization-specific";
    byId("concept-review-status").value = "proposed";
    byId("concept-attributes").value = "{}";
    byId("concept-provenance").value = JSON.stringify([{ source: "user", status: "proposed" }], null, 2);
    byId("concept-error").textContent = "";
    byId("concept-dialog").showModal();
}

function editConcept(id = selectedId) {
    const concept = model.concepts.find(item => item.id === id);
    if (!concept) return;
    byId("concept-original-id").value = concept.id;
    byId("concept-id").value = concept.id;
    byId("concept-name").value = concept.name;
    byId("concept-type").value = concept.type;
    byId("concept-knowledge-type").value = concept.knowledgeType;
    byId("concept-review-status").value = concept.review.status;
    byId("concept-reviewer").value = concept.review.reviewer ?? "";
    byId("concept-reviewed-at").value = concept.review.reviewedAt ?? "";
    byId("concept-definition").value = concept.definition;
    byId("concept-attributes").value = JSON.stringify(concept.attributes ?? {}, null, 2);
    byId("concept-provenance").value = JSON.stringify(concept.provenance, null, 2);
    byId("concept-dialog-title").textContent = "Edit concept";
    byId("concept-error").textContent = "";
    byId("concept-dialog").showModal();
}

function removeConcept(id = selectedId) {
    const concept = model.concepts.find(item => item.id === id);
    if (!concept) return;
    byId("remove-id").value = id;
    byId("remove-message").textContent = "Remove " + concept.name + " (" + concept.id + ")?";
    byId("remove-dialog").showModal();
}

function addRelationship() {
    byId("relationship-form").reset();
    byId("relationship-original-id").value = "";
    byId("relationship-title").textContent = "Add relationship";
    byId("relationship-cardinality").value = "many-to-one";
    byId("relationship-dialog").showModal();
}

function editRelationship(id) {
    const relationship = model.relationships.find(item => item.id === id);
    if (!relationship) return;
    byId("relationship-original-id").value = relationship.id;
    byId("relationship-id").value = relationship.id;
    byId("relationship-source").value = relationship.source;
    byId("relationship-target").value = relationship.target;
    byId("relationship-type").value = relationship.type;
    byId("relationship-cardinality").value = relationship.cardinality ?? "many-to-one";
    byId("relationship-title").textContent = "Edit relationship";
    byId("relationship-dialog").showModal();
}

function removeRelationship(id) {
    if (!model.relationships.some(item => item.id === id)) return;
    model.relationships = model.relationships.filter(item => item.id !== id);
    model.changeLog.push({ action: "removeRelationship", relationshipId: id });
    render();
}

function mergeConcepts() {
    byId("merge-form").reset();
    byId("merge-error").textContent = "";
    byId("merge-dialog").showModal();
}

function compareVersions() {
    byId("compare-previous").value = JSON.stringify(initialModel, null, 2);
    byId("comparison-results").innerHTML = "";
    byId("compare-error").textContent = "";
    byId("compare-dialog").showModal();
}

function downloadScope() {
    renderValidation();
    const errors = validateBrowserOntology(model);
    if (errors.length) { byId("validation-status").focus(); return; }
    const blob = new Blob([JSON.stringify(model, null, 2) + "\\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = model.id + "-scope.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
}

byId("concept-form").addEventListener("submit", event => {
    event.preventDefault();
    try {
        const originalId = byId("concept-original-id").value;
        const attributes = JSON.parse(byId("concept-attributes").value);
        const provenance = JSON.parse(byId("concept-provenance").value);
        if (!attributes || typeof attributes !== "object" || Array.isArray(attributes)) throw new Error("Attributes must be a JSON object.");
        if (!Array.isArray(provenance)) throw new Error("Provenance must be a JSON array.");
        const concept = {
            id: byId("concept-id").value.trim(),
            name: byId("concept-name").value,
            type: byId("concept-type").value,
            definition: byId("concept-definition").value,
            attributes,
            knowledgeType: byId("concept-knowledge-type").value,
            review: {
                status: byId("concept-review-status").value,
                reviewer: byId("concept-reviewer").value.trim() || null,
                reviewedAt: byId("concept-reviewed-at").value.trim() || null,
            },
            provenance,
        };
        if (originalId) {
            const index = model.concepts.findIndex(item => item.id === originalId);
            if (index < 0) throw new Error("The edited concept no longer exists.");
            model.concepts[index] = concept;
            if (concept.id !== originalId) {
                for (const item of model.relationships) {
                    if (item.source === originalId) item.source = concept.id;
                    if (item.target === originalId) item.target = concept.id;
                }
                for (const item of model.hierarchy) {
                    if (item.parent === originalId) item.parent = concept.id;
                    if (item.child === originalId) item.child = concept.id;
                }
                model.changeLog.push({ action: "editConcept", previousId: originalId, conceptId: concept.id });
            } else model.changeLog.push({ action: "editConcept", conceptId: concept.id });
        } else {
            model.concepts.push(concept);
            model.changeLog.push({ action: "addConcept", conceptId: concept.id });
        }
        selectedId = concept.id;
        byId("concept-dialog").close();
        render();
    } catch (error) { byId("concept-error").textContent = error instanceof SyntaxError ? "Invalid JSON: " + error.message : error.message; }
});

byId("remove-form").addEventListener("submit", event => {
    event.preventDefault();
    const id = byId("remove-id").value;
    model.concepts = model.concepts.filter(item => item.id !== id);
    model.relationships = model.relationships.filter(item => item.source !== id && item.target !== id);
    model.hierarchy = model.hierarchy.filter(item => item.parent !== id && item.child !== id);
    model.changeLog.push({ action: "removeConcept", conceptId: id });
    selectedId = null;
    byId("remove-dialog").close();
    render();
});

byId("relationship-form").addEventListener("submit", event => {
    event.preventDefault();
    const relationship = {
        id: byId("relationship-id").value.trim(),
        source: byId("relationship-source").value,
        target: byId("relationship-target").value,
        type: byId("relationship-type").value,
        cardinality: byId("relationship-cardinality").value,
    };
    const originalId = byId("relationship-original-id").value;
    if (originalId) {
        const index = model.relationships.findIndex(item => item.id === originalId);
        if (index < 0) throw new Error("The edited relationship no longer exists.");
        model.relationships[index] = relationship;
        model.changeLog.push({ action: "editRelationship", relationshipId: relationship.id });
    } else {
        model.relationships.push(relationship);
        model.changeLog.push({ action: "addRelationship", relationshipId: relationship.id });
    }
    byId("relationship-dialog").close();
    render();
});

byId("merge-form").addEventListener("submit", event => {
    event.preventDefault();
    const keepId = byId("merge-keep").value;
    const duplicateId = byId("merge-duplicate").value;
    if (keepId === duplicateId) { byId("merge-error").textContent = "Choose two different concepts."; return; }
    const keep = model.concepts.find(item => item.id === keepId);
    const duplicate = model.concepts.find(item => item.id === duplicateId);
    if (!keep || !duplicate) return;
    const provenance = [...keep.provenance, ...duplicate.provenance];
    keep.provenance = provenance.filter((item, index) => provenance.findIndex(other => deepEqual(item, other)) === index);
    keep.attributes = { ...(duplicate.attributes ?? {}), ...(keep.attributes ?? {}) };
    model.concepts = model.concepts.filter(item => item.id !== duplicateId);
    for (const item of model.relationships) {
        if (item.source === duplicateId) item.source = keepId;
        if (item.target === duplicateId) item.target = keepId;
    }
    model.relationships = model.relationships.filter(item => item.source !== item.target);
    const hierarchy = model.hierarchy.map(item => ({ parent: item.parent === duplicateId ? keepId : item.parent, child: item.child === duplicateId ? keepId : item.child })).filter(item => item.parent !== item.child);
    model.hierarchy = hierarchy.filter((item, index) => hierarchy.findIndex(other => deepEqual(item, other)) === index);
    model.changeLog.push({ action: "mergeConcepts", conceptId: keepId, mergedConcept: duplicate });
    selectedId = keepId;
    byId("merge-dialog").close();
    render();
});

byId("compare-form").addEventListener("submit", event => {
    event.preventDefault();
    try {
        const previous = JSON.parse(byId("compare-previous").value);
        const errors = validateBrowserOntology(previous);
        if (errors.length) throw new Error("Previous version is invalid:\\n" + errors.join("\\n"));
        byId("comparison-results").innerHTML = comparisonMarkup(compareModels(previous, model));
        byId("compare-error").textContent = "";
    } catch (error) {
        byId("comparison-results").innerHTML = "";
        byId("compare-error").textContent = error instanceof SyntaxError ? "Invalid JSON: " + error.message : error.message;
    }
});

for (const tab of document.querySelectorAll("[data-tab]")) tab.addEventListener("click", () => {
    for (const other of document.querySelectorAll("[data-tab]")) other.setAttribute("aria-selected", String(other === tab));
    for (const panel of document.querySelectorAll(".view")) panel.hidden = panel.id !== "panel-" + tab.dataset.tab;
});
byId("concept-filter").addEventListener("input", applyFilter);
byId("panel-graph").addEventListener("click", event => {
    const node = event.target.closest(".graph-node");
    if (node) selectConcept(node.dataset.conceptId);
});
byId("panel-graph").addEventListener("keydown", event => {
    if (!["Enter", " "].includes(event.key)) return;
    const node = event.target.closest(".graph-node");
    if (node) { event.preventDefault(); selectConcept(node.dataset.conceptId); }
});
byId("entity-list").addEventListener("click", event => {
    const button = event.target.closest(".entity-select");
    if (button) selectConcept(button.dataset.conceptId);
});
byId("panel-relationships").addEventListener("click", event => {
    const edit = event.target.closest(".relationship-edit");
    const remove = event.target.closest(".relationship-remove");
    if (edit) editRelationship(edit.dataset.relationshipId);
    if (remove) removeRelationship(remove.dataset.relationshipId);
});
byId("inspector").addEventListener("click", event => {
    if (event.target.id === "edit-selected") editConcept();
    if (event.target.id === "remove-selected") removeConcept();
});
byId("add-concept").addEventListener("click", addConcept);
byId("add-relationship").addEventListener("click", addRelationship);
byId("merge-duplicates").addEventListener("click", mergeConcepts);
byId("compare-versions").addEventListener("click", compareVersions);
byId("download-scope").addEventListener("click", downloadScope);
for (const name of dialogs) {
    const cancel = byId(name + "-cancel") ?? byId(name + "-close");
    if (cancel) cancel.addEventListener("click", () => byId(name + "-dialog").close());
}
Object.assign(window, { addConcept, editConcept, removeConcept, addRelationship, editRelationship, removeRelationship, mergeConcepts, compareVersions, downloadScope });
render();
</script>
</body>
</html>`;
}
