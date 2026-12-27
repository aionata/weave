import { validateOntology } from "./validation.mjs";

const byId = (left, right) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
const byValue = (left, right) => left < right ? -1 : left > right ? 1 : 0;
const conceptUri = (model, id) => `urn:weave:${model.id}:${id}`;
const conceptClass = id => Array.from(id).map((character, index) => {
    if (/[a-z0-9]/.test(character)) return index === 0 ? character.toUpperCase() : character;
    return `_${character.codePointAt(0).toString(16)}_`;
}).join("") || "Concept";
const sortedConcepts = model => [...model.concepts].sort(byId);
const sortedRelationships = model => [
    ...model.relationships,
    ...model.hierarchy.map(entry => ({
        id: `hierarchy:${entry.child}:${entry.parent}`,
        source: entry.child,
        target: entry.parent,
        type: "parent",
        cardinality: "many-to-one",
    })),
].sort(byId);

function turtleLiteral(value) {
    return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t").replace(/\u0008/g, "\\b").replace(/\f/g, "\\f")}"`;
}

function xml(value) {
    const text = String(value);
    for (const character of text) {
        const codePoint = character.codePointAt(0);
        const allowed = codePoint === 0x9 || codePoint === 0xa || codePoint === 0xd ||
            (codePoint >= 0x20 && codePoint <= 0xd7ff) || (codePoint >= 0xe000 && codePoint <= 0xfffd) ||
            (codePoint >= 0x10000 && codePoint <= 0x10ffff);
        if (!allowed) throw new Error(`XML 1.0 forbidden code point U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`);
    }
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function mermaidLabel(value) {
    return String(value).replace(/[<>"'&]/g, " ").replace(/[\[\]\\]/g, " ").replace(/\s+/g, " ").trim();
}

function markdownText(value) {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    return String(text).replace(/\\/g, "\\\\").replace(/([`*_[\]])/g, "\\$1").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\s*\r?\n\s*/g, " ");
}

function markdownDestination(value) {
    return Array.from(value).map(character => {
        const codePoint = character.codePointAt(0);
        if (/\s/u.test(character) || (codePoint >= 0x7f && codePoint <= 0x9f) || /[\\"'`<>()\[\]{}]/.test(character)) {
            return encodeURIComponent(character).replace(/[!'()*]/g, match => `%${match.charCodeAt(0).toString(16).toUpperCase()}`);
        }
        return character;
    }).join("");
}

function sourceLink(source) {
    return `[${markdownText(source)}](${markdownDestination(source)})`;
}

function jsonLd(model, concepts, relationships) {
    return JSON.stringify({
        "@context": {
            weave: "urn:weave:",
            id: "@id",
            name: "weave:name",
            version: "weave:version",
            definition: "weave:definition",
            attributes: { "@id": "weave:attributes", "@type": "@json" },
            knowledgeType: "weave:knowledgeType",
            review: {
                "@id": "weave:review",
                "@context": {
                    status: "weave:reviewStatus",
                    reviewer: "weave:reviewer",
                    reviewedAt: "weave:reviewedAt",
                },
            },
            parentOntologies: { "@id": "weave:parentOntology", "@type": "@json" },
            supersedes: { "@id": "weave:supersedes", "@type": "@json" },
            changeLog: { "@id": "weave:changeLog", "@type": "@json" },
            provenance: {
                "@id": "weave:provenance",
                "@context": {
                    source: "weave:source",
                    status: "weave:status",
                },
            },
            relationships: {
                "@id": "weave:relationship",
                "@context": {
                    type: "weave:predicate",
                    source: { "@id": "weave:source", "@type": "@id" },
                    target: { "@id": "weave:target", "@type": "@id" },
                    cardinality: "weave:cardinality",
                },
            },
            assumptions: { "@id": "weave:assumption", "@type": "@json" },
            unknowns: { "@id": "weave:unknown", "@type": "@json" },
        },
        "@id": `urn:weave:${model.id}`,
        version: model.version,
        provenance: model.provenance,
        review: model.review,
        assumptions: model.assumptions,
        unknowns: model.unknowns,
        parentOntologies: model.parentOntologies,
        supersedes: model.supersedes,
        changeLog: model.changeLog,
        "@graph": concepts.map(concept => ({
            id: conceptUri(model, concept.id),
            "@type": `weave:${concept.type}`,
            name: concept.name,
            definition: concept.definition,
            attributes: concept.attributes ?? {},
            knowledgeType: concept.knowledgeType,
            review: concept.review,
            provenance: concept.provenance,
            relationships: relationships.filter(rel => rel.source === concept.id).map(rel => ({
                id: conceptUri(model, rel.id),
                type: rel.type,
                source: conceptUri(model, rel.source),
                target: conceptUri(model, rel.target),
                cardinality: rel.cardinality,
            })),
        })),
    }, null, 2) + "\n";
}

function turtle(model, concepts, relationships) {
    const lines = [
        "@prefix weave: <urn:weave:> .",
        "@prefix owl: <http://www.w3.org/2002/07/owl#> .",
        "@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .",
        "@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .",
        "",
        "weave:Concept a owl:Class .",
        "weave:Ontology a owl:Class .",
        ...[...new Set(concepts.flatMap(concept => [`weave:${conceptClass(concept.id)} a owl:Class .`, `weave:${concept.type} a owl:Class .`]))].sort(byValue),
        ...[...new Set(relationships.map(rel => `weave:${rel.type} a owl:ObjectProperty .`))].sort(byValue),
        "",
        `<urn:weave:${model.id}> a weave:Ontology ;`,
        `    weave:name ${turtleLiteral(model.title)} ;`,
        `    weave:version ${turtleLiteral(model.version)} .`,
    ];
    lines.push(`<urn:weave:${model.id}> weave:reviewStatus ${turtleLiteral(model.review.status)} .`);
    if (model.review.reviewer) lines.push(`<urn:weave:${model.id}> weave:reviewer ${turtleLiteral(model.review.reviewer)} .`);
    if (model.review.reviewedAt) lines.push(`<urn:weave:${model.id}> weave:reviewedAt ${turtleLiteral(model.review.reviewedAt)} .`);
    for (const parent of model.parentOntologies) lines.push(`<urn:weave:${model.id}> weave:parentOntology [ weave:ontologyId ${turtleLiteral(parent.id)} ; weave:version ${turtleLiteral(parent.version)} ] .`);
    for (const parent of model.supersedes) lines.push(`<urn:weave:${model.id}> weave:supersedes [ weave:ontologyId ${turtleLiteral(parent.id)} ; weave:version ${turtleLiteral(parent.version)} ] .`);
    for (const assumption of model.assumptions) lines.push(`<urn:weave:${model.id}> weave:assumption ${turtleLiteral(typeof assumption === "string" ? assumption : JSON.stringify(assumption))} .`);
    for (const unknown of model.unknowns) lines.push(`<urn:weave:${model.id}> weave:unknown ${turtleLiteral(typeof unknown === "string" ? unknown : JSON.stringify(unknown))} .`);
    for (const entry of model.provenance) lines.push(`<urn:weave:${model.id}> weave:provenance [ weave:source ${turtleLiteral(entry.source)} ; weave:status ${turtleLiteral(entry.status)} ] .`);
    for (const concept of concepts) {
        lines.push("", `<${conceptUri(model, concept.id)}> a weave:Concept, weave:${conceptClass(concept.id)}, weave:${concept.type}, owl:NamedIndividual ;`);
        lines.push(`    weave:name ${turtleLiteral(concept.name)} ;`);
        lines.push(`    weave:definition ${turtleLiteral(concept.definition)} ;`);
        lines.push(`    weave:attributes ${turtleLiteral(JSON.stringify(concept.attributes ?? {}))} ;`);
        for (const [index, entry] of concept.provenance.entries()) {
            const end = index === concept.provenance.length - 1 ? " ." : " ;";
            lines.push(`    weave:provenance [ weave:source ${turtleLiteral(entry.source)} ; weave:status ${turtleLiteral(entry.status)} ]${end}`);
        }
        lines.push(`<${conceptUri(model, concept.id)}> weave:knowledgeType ${turtleLiteral(concept.knowledgeType)} .`);
        lines.push(`<${conceptUri(model, concept.id)}> weave:reviewStatus ${turtleLiteral(concept.review.status)} .`);
        if (concept.review.reviewer) lines.push(`<${conceptUri(model, concept.id)}> weave:reviewer ${turtleLiteral(concept.review.reviewer)} .`);
        if (concept.review.reviewedAt) lines.push(`<${conceptUri(model, concept.id)}> weave:reviewedAt ${turtleLiteral(concept.review.reviewedAt)} .`);
    }
    for (const rel of relationships) {
        lines.push("", `<${conceptUri(model, rel.source)}> weave:${rel.type} <${conceptUri(model, rel.target)}> .`);
        lines.push(`<${conceptUri(model, rel.id)}> a rdf:Statement ;`);
        lines.push(`    rdf:subject <${conceptUri(model, rel.source)}> ;`);
        lines.push(`    rdf:predicate weave:${rel.type} ;`);
        lines.push(`    rdf:object <${conceptUri(model, rel.target)}> ;`);
        lines.push(`    weave:cardinality ${turtleLiteral(rel.cardinality)} .`);
    }
    return lines.join("\n") + "\n";
}

function shacl(model, concepts, relationships) {
    const lines = [
        "@prefix weave: <urn:weave:> .",
        "@prefix sh: <http://www.w3.org/ns/shacl#> .",
        "@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .",
        "",
        "weave:ProvenanceShape a sh:NodeShape ;",
        "    sh:property [ sh:path weave:source ; sh:minCount 1 ; sh:datatype xsd:string ] ;",
        "    sh:property [ sh:path weave:status ; sh:minCount 1 ; sh:datatype xsd:string ] .",
        "",
        "weave:ReviewShape a sh:NodeShape ;",
        "    sh:property [ sh:path weave:reviewStatus ; sh:minCount 1 ; sh:datatype xsd:string ] .",
    ];
    for (const type of [...new Set(concepts.map(concept => concept.type))].sort(byValue)) {
        lines.push("", `weave:${type}Shape a sh:NodeShape ;`);
        lines.push(`    sh:targetClass weave:${type} ;`);
        lines.push("    sh:property [ sh:path weave:name ; sh:minCount 1 ; sh:datatype xsd:string ] ;");
        lines.push("    sh:property [ sh:path weave:definition ; sh:minCount 1 ; sh:datatype xsd:string ] ;");
        lines.push("    sh:property [ sh:path weave:provenance ; sh:minCount 1 ; sh:node weave:ProvenanceShape ] ;");
        lines.push("    sh:property [ sh:path weave:knowledgeType ; sh:minCount 1 ; sh:datatype xsd:string ] ;");
        lines.push("    sh:property [ sh:path weave:review ; sh:minCount 1 ; sh:node weave:ReviewShape ] .");
    }
    const groups = new Map();
    for (const rel of relationships) {
        const source = model.concepts.find(concept => concept.id === rel.source);
        const target = model.concepts.find(concept => concept.id === rel.target);
        if (!source || !target) continue;
        const key = `${source.type}:${rel.type}`;
        if (!groups.has(key)) groups.set(key, { sourceType: source.type, predicate: rel.type, targetTypes: new Set() });
        groups.get(key).targetTypes.add(target.type);
    }
    for (const key of [...groups.keys()].sort(byValue)) {
        const group = groups.get(key);
        const predicateName = group.predicate[0].toUpperCase() + group.predicate.slice(1);
        const targets = [...group.targetTypes].sort(byValue).map(type => `[ sh:class weave:${type} ]`).join(" ");
        lines.push("", `weave:${group.sourceType}${predicateName}Shape a sh:NodeShape ;`);
        lines.push(`    sh:targetClass weave:${group.sourceType} ;`);
        lines.push(`    sh:property [ sh:path weave:${group.predicate} ; sh:or ( ${targets} ) ] .`);
    }
    lines.push("", "weave:HierarchyCycleConstraint a sh:NodeShape ;");
    lines.push("    sh:targetClass weave:Concept ;");
    lines.push("    sh:sparql [");
    lines.push("        a sh:SPARQLConstraint ;");
    lines.push('        sh:message "Hierarchy cycle detected" ;');
    lines.push('        sh:select """SELECT $this WHERE { $this (weave:parent|weave:initiativeOf|weave:subdomainOf)+ $this . }"""');
    lines.push("    ] .");
    return lines.join("\n") + "\n";
}

function graphMl(model, concepts, relationships) {
    const lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<graphml xmlns="http://graphml.graphdrawing.org/xmlns">',
        '  <key id="name" for="node" attr.name="name" attr.type="string"/>',
        '  <key id="type" for="node" attr.name="type" attr.type="string"/>',
        '  <key id="definition" for="node" attr.name="definition" attr.type="string"/>',
        '  <key id="provenance" for="node" attr.name="provenance" attr.type="string"/>',
        '  <key id="knowledgeType" for="node" attr.name="knowledgeType" attr.type="string"/>',
        '  <key id="reviewStatus" for="node" attr.name="reviewStatus" attr.type="string"/>',
        '  <key id="review" for="node" attr.name="review" attr.type="string"/>',
        '  <key id="modelProvenance" for="graph" attr.name="modelProvenance" attr.type="string"/>',
        '  <key id="modelReview" for="graph" attr.name="modelReview" attr.type="string"/>',
        '  <key id="uri" for="node" attr.name="uri" attr.type="string"/>',
        '  <key id="predicate" for="edge" attr.name="predicate" attr.type="string"/>',
        '  <key id="cardinality" for="edge" attr.name="cardinality" attr.type="string"/>',
        `  <graph id="${xml(model.id)}" edgedefault="directed">`,
        `    <data key="modelProvenance">${xml(JSON.stringify(model.provenance))}</data>`,
        `    <data key="modelReview">${xml(JSON.stringify(model.review))}</data>`,
    ];
    for (const concept of concepts) {
        lines.push(`    <node id="${xml(concept.id)}">`);
        lines.push(`      <data key="name">${xml(concept.name)}</data>`);
        lines.push(`      <data key="type">${xml(concept.type)}</data>`);
        lines.push(`      <data key="definition">${xml(concept.definition)}</data>`);
        lines.push(`      <data key="provenance">${xml(JSON.stringify(concept.provenance))}</data>`);
        lines.push(`      <data key="knowledgeType">${xml(concept.knowledgeType)}</data>`);
        lines.push(`      <data key="reviewStatus">${xml(concept.review.status)}</data>`);
        lines.push(`      <data key="review">${xml(JSON.stringify(concept.review))}</data>`);
        lines.push(`      <data key="uri">${xml(conceptUri(model, concept.id))}</data>`);
        lines.push("    </node>");
    }
    for (const rel of relationships) {
        lines.push(`    <edge id="${xml(rel.id)}" source="${xml(rel.source)}" target="${xml(rel.target)}">`);
        lines.push(`      <data key="predicate">${xml(rel.type)}</data>`);
        lines.push(`      <data key="cardinality">${xml(rel.cardinality)}</data>`);
        lines.push("    </edge>");
    }
    lines.push("  </graph>", "</graphml>");
    return lines.join("\n") + "\n";
}

function mermaid(concepts, relationships) {
    const nodeIds = new Map(concepts.map((concept, index) => [concept.id, `n${index}`]));
    const lines = ["graph TD"];
    for (const concept of concepts) lines.push(`    ${nodeIds.get(concept.id)}["${mermaidLabel(concept.name)}"]`);
    for (const rel of relationships) {
        if (nodeIds.has(rel.source) && nodeIds.has(rel.target)) lines.push(`    ${nodeIds.get(rel.source)} -->|${mermaidLabel(rel.type)}| ${nodeIds.get(rel.target)}`);
    }
    return lines.join("\n") + "\n";
}

function markdownConcept(concept) {
    const provenance = concept.provenance.map(entry => `${sourceLink(entry.source)} (${markdownText(entry.status)})`).join("; ");
    return `- **${markdownText(concept.name)}** (\`${markdownText(concept.id)}\`): ${markdownText(concept.definition)}\n  - Classification: ${markdownText(concept.knowledgeType)}; Review: ${markdownText(concept.review.status)}\n  - Provenance: ${provenance}`;
}

function markdown(model, concepts, relationships) {
    const facts = concepts.filter(concept => concept.provenance.some(entry => entry.status === "accepted"));
    const proposed = concepts.filter(concept => concept.provenance.some(entry => entry.status === "proposed"));
    const rejected = concepts.filter(concept => concept.provenance.length > 0 && concept.provenance.every(entry => entry.status === "rejected"));
    const errors = [...validateOntology(model)].sort(byValue);
    const lines = [
        `# ${markdownText(model.title)}`, "", `Version: ${markdownText(model.version)}`, "",
        `Model review: ${markdownText(model.review.status)}`, "",
        "## Model provenance", "",
        ...(model.provenance.length ? model.provenance.map(entry => `- ${sourceLink(entry.source)} (${markdownText(entry.status)})`) : ["- None recorded."]),
        "", "## Facts", "",
    ];
    lines.push(...(facts.length ? facts.map(markdownConcept) : ["- None recorded."]));
    lines.push("", "## Proposed concepts", "");
    lines.push(...(proposed.length ? proposed.map(markdownConcept) : ["- None recorded."]));
    if (rejected.length) lines.push("", "## Rejected concepts", "", ...rejected.map(markdownConcept));
    lines.push("", "## Relationships", "");
    lines.push(...(relationships.length ? relationships.map(rel => `- \`${markdownText(rel.source)}\` **${markdownText(rel.type)}** \`${markdownText(rel.target)}\` (${markdownText(rel.cardinality)})`) : ["- None recorded."]));
    lines.push("", "## Assumptions", "");
    lines.push(...(model.assumptions.length ? model.assumptions.map(item => `- ${markdownText(item)}`) : ["- None recorded."]));
    lines.push("", "## Unknowns", "");
    lines.push(...(model.unknowns.length ? model.unknowns.map(item => `- ${markdownText(item)}`) : ["- None recorded."]));
    lines.push("", "## Validation status", "", `Status: ${errors.length ? "invalid" : "valid"}`);
    if (errors.length) lines.push("", ...errors.map(error => `- ${markdownText(error)}`));
    return lines.join("\n") + "\n";
}

export function serializeOntology(model) {
    const concepts = sortedConcepts(model);
    const relationships = sortedRelationships(model);
    return {
        jsonld: jsonLd(model, concepts, relationships),
        turtle: turtle(model, concepts, relationships),
        shacl: shacl(model, concepts, relationships),
        graphml: graphMl(model, concepts, relationships),
        mermaid: mermaid(concepts, relationships),
        markdown: markdown(model, concepts, relationships),
    };
}
