import { isDeepStrictEqual } from "node:util";
import { normalizeScope } from "./model.mjs";

const PARENT_TYPES = new Set(["parent", "initiativeOf", "subdomainOf"]);

function parentReference(model) {
    return {
        id: model.id,
        version: model.version,
        concepts: model.concepts.map(concept => ({ id: concept.id, type: concept.type })),
    };
}

function effectiveConcepts(model) {
    const concepts = new Map();
    for (const parent of model.parentOntologies ?? []) {
        for (const concept of parent.concepts) if (!concepts.has(concept.id)) concepts.set(concept.id, concept);
    }
    for (const concept of model.concepts) concepts.set(concept.id, concept);
    return concepts;
}

export function extendOntology(base, extension) {
    if (typeof extension.version !== "string" || !extension.version.trim()) throw new Error("Extension version is required and must differ from the base version");
    if (extension.version === base.version) throw new Error(`Extension version must differ from base version: ${base.version}`);
    const extensionIds = new Set();
    const baseConcepts = effectiveConcepts(base);
    for (const concept of extension.concepts) {
        if (!concept.id) throw new Error("Invalid extension concept");
        if (extensionIds.has(concept.id)) throw new Error(`Duplicate extension concept id: ${concept.id}`);
        extensionIds.add(concept.id);
    }
    for (const id of extensionIds) {
        if (baseConcepts.has(id)) throw new Error(`Conflicting extension concept id: ${id}`);
    }
    const extensionRelationshipIds = new Set();
    for (const relationship of extension.relationships) {
        if (!relationship.id) throw new Error("Invalid extension relationship");
        if (extensionRelationshipIds.has(relationship.id)) throw new Error(`Duplicate extension relationship id: ${relationship.id}`);
        extensionRelationshipIds.add(relationship.id);
    }
    for (const id of extensionRelationshipIds) {
        if (base.relationships.some(relationship => relationship.id === id)) throw new Error(`Conflicting extension relationship id: ${id}`);
    }
    return normalizeScope({
        ...base,
        version: extension.version,
        concepts: extension.concepts,
        relationships: extension.relationships,
        hierarchy: extension.hierarchy ?? [],
        provenance: extension.provenance ?? [],
        review: extension.review,
        assumptions: extension.assumptions ?? [],
        unknowns: extension.unknowns ?? [],
        parentOntologies: [...(base.parentOntologies ?? []), parentReference(base)],
        supersedes: [...(base.supersedes ?? []), { id: base.id, version: base.version }],
        changeLog: [...base.changeLog, {
            action: "extension",
            concepts: extension.concepts.map(item => item.id),
            provenance: extension.provenance ?? [],
        }],
    });
}

export function compareOntologies(before, after) {
    const beforeConcepts = effectiveConcepts(before);
    const afterConcepts = effectiveConcepts(after);
    const beforeOwnConcepts = new Map(before.concepts.map(item => [item.id, item]));
    const afterOwnConcepts = new Map(after.concepts.map(item => [item.id, item]));
    const beforeRelationships = new Map(before.relationships.map(item => [item.id, item]));
    const afterRelationships = new Map(after.relationships.map(item => [item.id, item]));
    const beforeParents = new Map(before.relationships.filter(item => PARENT_TYPES.has(item.type)).map(item => [item.id, item]));
    const afterParents = new Map(after.relationships.filter(item => PARENT_TYPES.has(item.type)).map(item => [item.id, item]));
    const parentImpacts = [
        ...after.relationships.filter(item => PARENT_TYPES.has(item.type) && (!beforeParents.has(item.id) || !isDeepStrictEqual(beforeParents.get(item.id), item))),
        ...before.relationships.filter(item => PARENT_TYPES.has(item.type) && !afterParents.has(item.id)),
    ].map(item => ({ initiativeId: item.source, parentId: item.target, change: "review-required" }));
    const hierarchyImpacts = [
        ...after.hierarchy.filter(item => !before.hierarchy.some(other => isDeepStrictEqual(other, item))),
        ...before.hierarchy.filter(item => !after.hierarchy.some(other => isDeepStrictEqual(other, item))),
    ].map(item => ({ initiativeId: item.child, parentId: item.parent, change: "review-required" }));
    const beforeLinks = new Map((before.parentOntologies ?? []).map(item => [item.id, item]));
    const linkedParentImpacts = (after.parentOntologies ?? []).filter(item => beforeLinks.has(item.id) && beforeLinks.get(item.id).version !== item.version).map(item => ({
        initiativeId: after.id,
        parentId: item.id,
        change: "review-required",
        fromVersion: beforeLinks.get(item.id).version,
        toVersion: item.version,
    }));
    return {
        addedConcepts: [...afterConcepts.values()].filter(item => !beforeConcepts.has(item.id)),
        removedConcepts: [...beforeConcepts.values()].filter(item => !afterConcepts.has(item.id)),
        changedConcepts: after.concepts.filter(item => beforeOwnConcepts.has(item.id) && afterOwnConcepts.has(item.id) && !isDeepStrictEqual(beforeOwnConcepts.get(item.id), item)),
        addedRelationships: after.relationships.filter(item => !beforeRelationships.has(item.id)),
        removedRelationships: before.relationships.filter(item => !afterRelationships.has(item.id)),
        changedRelationships: after.relationships.filter(item => beforeRelationships.has(item.id) && !isDeepStrictEqual(beforeRelationships.get(item.id), item)),
        parentImpacts: [...parentImpacts, ...hierarchyImpacts, ...linkedParentImpacts],
    };
}
