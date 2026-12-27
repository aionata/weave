# Dynamic Ontology Generation and Industry Context Engine Design

## Objective

Replace the assumption that industry knowledge must begin as a static industry pack with a guided, user-driven ontology generation skill. Users can create industry, domain, subdomain, and initiative ontologies from natural language, approved documents, existing schemas, and prior ontologies, then validate, extend, visualize, version, export, and reuse them as agent-consumable context.

The capability is `weave.industry.ontology-generator` at `enterprise/skills/discovery/ontology-generator`, edition `ENTERPRISE`. Existing industry packs and their knowledge-only content remain unchanged.

## Product boundaries

- Users need no RDF, OWL, SHACL, or graph-modeling expertise.
- AI-assisted extraction is always a proposal, not authoritative industry knowledge.
- Generally accepted industry knowledge remains distinguishable from organization-specific claims, assumptions, and unknowns.
- No legal, regulatory, clinical, financial, production, or compliance certification is inferred.
- No live AI-host invocation is claimed by generating artifacts; host compatibility remains Untested.
- Approved documents and confidential content require explicit handling decisions. Credentials, session material, and secret values are never accepted or logged.

## Ontology model

Use one canonical, versioned ontology model for all exports and views. It contains:

- Stable concept IDs, names, definitions, classifications, and types.
- Industries, domains, subdomains, and initiatives with hierarchy and cross-links.
- Actors, stakeholders, roles, responsibilities, and organizational dependencies.
- Entities, attributes, object properties, data properties, and relationship cardinality where relevant.
- Processes, activities, events, resources, business rules, constraints, and KPIs.
- Provenance, source references, assumptions, uncertainty, unresolved questions, and review status.
- Version metadata, parent ontology links, change history, and supersession relationships.

Industry models provide broad terminology and structure. Domain and subdomain models specialize them. Initiative models add objectives, stakeholders, activities, entities, KPIs, dependencies, constraints, and terminology while referencing rather than duplicating parent concepts.

## Guided creation and ingestion

Support these initiation modes:

1. Natural-language scope discovery with clarifying questions for missing objectives and boundaries.
2. Approved documents, including PDFs, Word documents, spreadsheets, process documents, technical references, knowledge graphs, API specifications, data dictionaries, policies, SOPs, and research reports.
3. Conversational instructions to add, modify, classify, merge, separate, or remove concepts and relationships.
4. Existing ontology import and extension, including initiative-specific extensions and combining relevant knowledge from multiple models.

Document analysis separates source-backed facts from proposed concepts. Users review scope, boundaries, assumptions, and gaps before generation proceeds. Unsupported inputs fail clearly without fabricated extraction.

## Validation and refinement

Validate before generation and after edits:

- Required fields, supported schema versions, unique stable IDs, and valid concept types.
- Parent existence, relationship targets, direction, cardinality, and supported relationship semantics.
- Duplicate concepts, conflicting definitions, invalid hierarchies, and circular dependencies.
- Terminology consistency, conflicting constraints, missing evidence, and disconnected concepts.
- Provenance completeness and clear separation of accepted knowledge, organization-specific knowledge, assumptions, and unknowns.
- Scope/output containment and exclusive artifact creation.

Return actionable issues and suggested corrections. Invalid structures never produce a completion marker. Preserve valid existing work when validation fails.

## Interactive exploration and editing

Generate a local, dependency-free HTML/SVG/JavaScript environment with no external scripts or network requirement. It provides:

- Graph, entity list, relationship table, and hierarchy-tree views.
- Expand/collapse hierarchy, filtering, and inspection of definitions, attributes, provenance, and uncertainty.
- Add, edit, and remove concepts and relationships, plus merge of confirmed duplicates.
- Disconnected-concept identification and structured correction guidance.
- Version comparison with concept/relationship additions, removals, and changes.
- Conversational refinement translated into explicit, reviewable scope changes.
- Scope JSON export for validation and regeneration, without storing session data in browser localStorage.

Visualization is a projection of the canonical model, never a second source of truth.

## Lifecycle and context generation

Support saving, versioning, importing, extending, reviewing, comparing, and sharing ontologies. Extensions reference parent concepts rather than copying them. Parent changes surface potentially affected domain and initiative models for review instead of silently rewriting dependents.

Validated models generate scoped reusable context containing industry overview, domain definitions, terminology, entity descriptions, relationship definitions, process descriptions, business rules, dependencies, standards, constraints, and initiative-specific context.

Context is selectable by industry, domain, subdomain, initiative, actor, process, or agent role so consumers need not ingest the complete industry model. Include provenance and review status in context packages.

## Export representations

Generate all formats from the canonical model:

- JSON-LD for linked-data exchange and agent integrations.
- RDF/OWL Turtle for classes, properties, inheritance, restrictions, and semantic reasoning.
- SHACL for graph-shape and relationship validation.
- GraphML for graph interchange and visualization.
- Mermaid for lightweight documentation diagrams.
- Markdown discovery briefs for human and agent consumption.

Serialization is independent from visualization and editing. Formatting errors do not alter the canonical model or imply validity.

## Failure and approval behavior

Invalid inputs, unsupported documents, duplicate IDs, invalid relationships, cycles, unsafe paths, conflicting edits, unavailable runtimes, and failed assertions produce actionable diagnostics and no success artifact. Existing output is never overwritten silently.

Generation and refinement require human review before an ontology becomes authoritative context. Approvals remain pending unless actual human confirmation is recorded. Generated evidence is not production certification.

## Validation strategy

Use synthetic healthcare, banking, retail, and custom-initiative fixtures to cover:

- Scratch creation and guided scope discovery.
- Approved-document extraction and unsupported-input failures.
- Industry/domain/subdomain/initiative hierarchy and parent references.
- Conversational and graph edits, duplicate merging, and disconnected concepts.
- Import, extension, parent-impact reporting, and version comparison.
- JSON-LD, RDF/OWL, SHACL, GraphML, Mermaid, Markdown, and scope JSON generation and round trips.
- Interactive graph editing and local browser assertions using the automation-test workflow.
- Output containment, overwrite prevention, provenance, uncertainty, and context slicing.
- Installed-output execution without source-checkout access.

Run focused skill tests, real browser tests, installed-output acceptance, existing Phase 1–2D regressions, strict TypeScript builds, and the complete suite. Record actual counts, skipped scenarios, browser/platform details, and remaining qualification limits.

## Implementation boundaries

The first implementation must not include a public registry, external contribution channel, general-purpose ontology database, inference service, marketplace, or deployment platform. Keep validation deterministic and local, use existing project conventions and declared dependencies, and avoid introducing infrastructure that the skill does not require.
