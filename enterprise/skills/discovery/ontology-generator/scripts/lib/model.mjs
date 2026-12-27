const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

function reviewStatus(provenance) {
    if (provenance.some(entry => entry.status === "accepted")) return "accepted";
    if (provenance.length > 0 && provenance.every(entry => entry.status === "rejected")) return "rejected";
    return "proposed";
}

function normalizeReview(review, fallback) {
    return {
        status: review?.status ?? fallback,
        reviewer: review?.reviewer ?? null,
        reviewedAt: review?.reviewedAt ?? null,
    };
}

export function normalizeScope(input) {
    if (!input || input.schemaVersion !== "weave.ontology/v1") throw new Error("Unsupported ontology schemaVersion");
    for (const field of ["id", "title", "version"]) {
        if (typeof input[field] !== "string" || !input[field].trim()) throw new Error(`Missing ${field}`);
    }
    if (!ID.test(input.id)) throw new Error(`Invalid ontology id: ${input.id}`);
    if (!Array.isArray(input.concepts) || input.concepts.length === 0) throw new Error("Ontology concepts are required");
    const concepts = input.concepts.map(concept => ({
        id: concept.id,
        name: concept.name,
        type: concept.type,
        definition: concept.definition,
        attributes: concept.attributes ?? {},
        knowledgeType: concept.knowledgeType ?? "organization-specific",
        review: normalizeReview(concept.review, reviewStatus(Array.isArray(concept.provenance) ? concept.provenance : [])),
        provenance: concept.provenance,
    }));
    return {
        schemaVersion: "weave.ontology/v1",
        id: input.id,
        title: input.title,
        version: input.version,
        concepts,
        relationships: (input.relationships ?? []).map(rel => ({ ...rel, cardinality: rel.cardinality ?? "many-to-one" })),
        hierarchy: input.hierarchy ?? [],
        provenance: input.provenance ?? [],
        review: normalizeReview(input.review, "proposed"),
        assumptions: input.assumptions ?? [],
        unknowns: input.unknowns ?? [],
        parentOntologies: (input.parentOntologies ?? []).map(parent => ({
            id: parent.id,
            version: parent.version,
            concepts: parent.concepts.map(concept => ({ id: concept.id, type: concept.type })),
        })),
        supersedes: (input.supersedes ?? []).map(parent => ({ id: parent.id, version: parent.version })),
        changeLog: input.changeLog ?? [],
    };
}
