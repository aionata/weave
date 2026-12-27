const SELECTOR_TYPES = {
    industry: "Industry",
    domain: "Domain",
    subdomain: "Subdomain",
    initiative: "Initiative",
    actor: "Actor",
    process: "Process",
};
const SELECTOR_ORDER = ["initiative", "domain", "subdomain", "industry", "actor", "process", "agentRole"];

export function generateContext(model, selector = {}) {
    if (!selector || typeof selector !== "object" || Array.isArray(selector)) throw new Error("Context selector must be an object");
    for (const key of Object.keys(selector)) if (!SELECTOR_ORDER.includes(key)) throw new Error(`Unsupported selector: ${key}`);
    const selectedKey = SELECTOR_ORDER.find(key => selector[key] !== undefined);
    if (Object.keys(selector).length > 0 && !selectedKey) throw new Error(`Missing selected ${Object.keys(selector)[0]} ID`);
    const selectedValue = selectedKey ? selector[selectedKey] : undefined;
    if (selectedKey && (typeof selectedValue !== "string" || !selectedValue.trim())) throw new Error(`Missing selected ${selectedKey} ID`);
    let selectedConcept;
    if (selectedKey === "agentRole") {
        selectedConcept = model.concepts.find(item => {
            const roles = item.attributes?.agentRoles ?? item.attributes?.agentRole ?? [];
            return Array.isArray(roles) ? roles.includes(selectedValue) : roles === selectedValue;
        });
        if (!selectedConcept) throw new Error(`Missing selected agentRole: ${selectedValue}`);
    } else if (selectedKey) {
        selectedConcept = model.concepts.find(item => item.id === selectedValue);
        if (!selectedConcept) throw new Error(`Missing selected ${selectedKey} ID: ${selectedValue}`);
        const expectedType = SELECTOR_TYPES[selectedKey];
        if (selectedConcept.type !== expectedType) throw new Error(`Expected ${expectedType} for ${selectedKey} selector: ${selectedValue}`);
    }
    const ids = new Set(selectedConcept ? [selectedConcept.id] : []);
    const concepts = model.concepts.filter(item => ids.size === 0 || ids.has(item.id) || model.relationships.some(rel =>
        (ids.has(rel.source) && item.id === rel.target) || (ids.has(rel.target) && item.id === rel.source)) || model.hierarchy.some(entry =>
        (ids.has(entry.parent) && item.id === entry.child) || (ids.has(entry.child) && item.id === entry.parent)));
    const selected = new Set(concepts.map(item => item.id));
    return {
        title: selectedValue ?? model.title,
        facts: concepts.filter(item => item.provenance.some(entry => entry.status === "accepted")),
        assumptions: model.assumptions,
        unknowns: model.unknowns,
        provenance: model.provenance,
        review: model.review,
        parentOntologies: model.parentOntologies,
        supersedes: model.supersedes,
        concepts,
        relationships: model.relationships.filter(rel => selected.has(rel.source) && selected.has(rel.target)),
        hierarchy: model.hierarchy.filter(entry => selected.has(entry.parent) && selected.has(entry.child)),
    };
}
