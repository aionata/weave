const TYPES = new Set(["Industry", "Domain", "Subdomain", "Initiative", "Actor", "Process", "Entity", "Attribute", "Event", "Resource", "Rule", "Constraint", "KPI"]);
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const RELATIONSHIP_TYPES = new Set(["parent", "initiativeOf", "subdomainOf", "relatedTo", "dependsOn", "performs", "owns", "triggers", "measures", "constrains"]);
const PARENT_TYPES = new Set(["parent", "initiativeOf", "subdomainOf"]);
const CARDINALITIES = new Set(["one-to-one", "one-to-many", "many-to-one", "many-to-many"]);
const PROVENANCE_STATUSES = new Set(["proposed", "accepted", "rejected"]);
const KNOWLEDGE_TYPES = new Set(["industry-standard", "organization-specific", "assumption", "unknown"]);
const DIRECTION_RULES = new Map([
    ["parent", new Map([
        ["Industry", ["Industry"]],
        ["Domain", ["Industry"]],
        ["Subdomain", ["Domain"]],
        ["Initiative", ["Domain", "Subdomain"]],
    ])],
    ["initiativeOf", new Map([["Initiative", ["Domain", "Subdomain"]]])],
    ["subdomainOf", new Map([["Subdomain", ["Domain"]]])],
    ["performs", new Map([["Actor", ["Process"]]])],
    ["owns", new Map([["Actor", ["Resource"]]])],
    ["triggers", new Map([["Event", ["Process"]]])],
    ["measures", new Map([["KPI", ["Process", "Initiative"]]])],
    ["constrains", new Map([
        ["Rule", ["Process", "Entity", "Initiative"]],
        ["Constraint", ["Process", "Entity", "Initiative"]],
    ])],
]);

function hasValidDirection(type, sourceType, targetType) {
    const sourceRules = DIRECTION_RULES.get(type);
    return !sourceRules || (sourceRules.get(sourceType) ?? []).includes(targetType);
}

function validateProvenanceEntries(entries, ownerId, errors) {
    for (const [index, entry] of entries.entries()) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            errors.push(`invalid provenance entry: ${ownerId}[${index}]`);
            continue;
        }
        if (typeof entry.source !== "string" || !entry.source.trim()) errors.push(`missing provenance source: ${ownerId}[${index}]`);
        if (!PROVENANCE_STATUSES.has(entry.status)) errors.push(`invalid provenance status: ${ownerId}[${index}]`);
    }
}

export function normalizedName(value) {
    return String(value ?? "").normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function validateOntology(model) {
    const errors = [];
    const ids = new Set();
    const conceptsById = new Map();
    const names = new Map();
    for (const concept of model.concepts) {
        if (!ID.test(concept.id)) errors.push(`invalid concept id: ${concept.id}`);
        if (ids.has(concept.id)) errors.push(`duplicate concept id: ${concept.id}`);
        ids.add(concept.id);
        conceptsById.set(concept.id, concept);
        if (!TYPES.has(concept.type)) errors.push(`invalid concept type: ${concept.type}`);
        if (concept.knowledgeType !== undefined && !KNOWLEDGE_TYPES.has(concept.knowledgeType)) errors.push(`invalid knowledge type: ${concept.id}`);
        if (concept.review !== undefined && !PROVENANCE_STATUSES.has(concept.review.status)) errors.push(`invalid review status: ${concept.id}`);
        if (typeof concept.definition !== "string" || !concept.definition.trim()) errors.push(`missing definition: ${concept.id}`);
        if (!Array.isArray(concept.provenance) || concept.provenance.length === 0) errors.push(`missing provenance: ${concept.id}`);
        if (Array.isArray(concept.provenance)) validateProvenanceEntries(concept.provenance, concept.id, errors);
        const name = normalizedName(concept.name);
        if (name) {
            if (names.has(name)) {
                const first = names.get(name);
                errors.push(`duplicate concept name: ${first.name} / ${concept.name} (${first.id}, ${concept.id}); rename or merge the concepts`);
                if (String(first.definition ?? "").trim() !== String(concept.definition ?? "").trim()) {
                    errors.push(`conflicting definition: ${first.id} and ${concept.id} share a normalized name but differ; reconcile the definitions or constraints`);
                }
            } else names.set(name, concept);
        }
    }
    for (const parent of model.parentOntologies ?? []) {
        for (const concept of parent.concepts) {
            if (!ids.has(concept.id)) {
                ids.add(concept.id);
                conceptsById.set(concept.id, concept);
            }
        }
    }
    if (!Array.isArray(model.provenance)) errors.push(`invalid provenance: ${model.id}`);
    else validateProvenanceEntries(model.provenance, model.id, errors);
    if (model.review !== undefined && !PROVENANCE_STATUSES.has(model.review.status)) errors.push(`invalid review status: ${model.id}`);
    const relationshipIds = new Set();
    const connected = new Set();
    for (const rel of model.relationships) {
        if (!ID.test(rel.id)) errors.push(`invalid relationship id: ${rel.id}`);
        if (relationshipIds.has(rel.id)) errors.push(`duplicate relationship id: ${rel.id}`);
        relationshipIds.add(rel.id);
        if (!RELATIONSHIP_TYPES.has(rel.type)) errors.push(`unsupported relationship type: ${rel.type}`);
        if (rel.cardinality !== undefined && !CARDINALITIES.has(rel.cardinality)) errors.push(`invalid cardinality: ${rel.id}`);
        if (!ids.has(rel.source)) errors.push(`missing relationship source: ${rel.source} for ${rel.id}`);
        if (!ids.has(rel.target)) errors.push(`missing relationship target: ${rel.target} for ${rel.id}`);
        connected.add(rel.source);
        connected.add(rel.target);
        if (rel.source === rel.target) errors.push(`self-referential relationship: ${rel.id}`);
        const source = conceptsById.get(rel.source);
        const target = conceptsById.get(rel.target);
        if (source && target && !hasValidDirection(rel.type, source.type, target.type)) {
            errors.push(`invalid relationship direction: ${rel.id} (${source.type} ${rel.type} ${target.type})`);
        }
    }
    const parents = new Map(model.concepts.map(concept => [concept.id, model.relationships.filter(rel => rel.source === concept.id && PARENT_TYPES.has(rel.type)).map(rel => rel.target)]));
    if (!Array.isArray(model.hierarchy)) errors.push(`invalid hierarchy: ${model.id}`);
    else {
        for (const [index, entry] of model.hierarchy.entries()) {
            if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
                errors.push(`invalid hierarchy entry: ${index}`);
                continue;
            }
            let valid = true;
            if (!ids.has(entry.parent)) { errors.push(`missing hierarchy parent: ${entry.parent} at index ${index}`); valid = false; }
            if (!ids.has(entry.child)) { errors.push(`missing hierarchy child: ${entry.child} at index ${index}`); valid = false; }
            if (entry.parent === entry.child) { errors.push(`self-referential hierarchy entry: ${index}`); valid = false; }
            connected.add(entry.parent);
            connected.add(entry.child);
            const parent = conceptsById.get(entry.parent);
            const child = conceptsById.get(entry.child);
            if (parent && child && !hasValidDirection("parent", child.type, parent.type)) {
                errors.push(`invalid hierarchy direction at index ${index} (${child.type} parent ${parent.type})`);
                valid = false;
            }
            if (valid && parents.has(entry.child)) parents.get(entry.child).push(entry.parent);
        }
    }
    for (const concept of model.concepts) {
        if (model.concepts.length > 1 && !connected.has(concept.id)) {
            errors.push(`disconnected concept: ${concept.id}; add a relationship or hierarchy entry connecting it to the ontology`);
        }
        if (!["Industry", "Domain", "Subdomain", "Initiative"].includes(concept.type)) continue;
        const targets = parents.get(concept.id) ?? [];
        if (targets.length > 1) errors.push(`expected at most one parent for ${concept.id}`);
        else if (["Subdomain", "Initiative"].includes(concept.type) && targets.length === 0) errors.push(`expected one parent for ${concept.id}`);
        for (const target of targets) if (target && !ids.has(target)) errors.push(`missing parent ${target} for ${concept.id}`);
    }
    const visiting = new Set(), visited = new Set();
    function visit(id) {
        if (visiting.has(id)) { errors.push(`hierarchy cycle at ${id}`); return; }
        if (visited.has(id)) return;
        visiting.add(id);
        for (const target of parents.get(id) ?? []) if (target) visit(target);
        visiting.delete(id);
        visited.add(id);
    }
    for (const id of parents.keys()) visit(id);
    return errors;
}
