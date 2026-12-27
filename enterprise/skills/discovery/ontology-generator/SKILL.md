---
name: ontology-generator
description: Use when approved natural-language, document, conversational, or existing-ontology inputs need a reviewed canonical ontology and reusable industry context.
---

# ontology-generator

## Purpose

Create and refine industry, domain, subdomain, and initiative ontologies from approved inputs. Keep one canonical scope as the source for validation, reusable context, visualization, editing, and every export.

## Scope

The deterministic runner accepts `weave.ontology/v1` JSON. Guided AI-assisted extraction can help turn natural language and readable approved documents into proposed scope content. Generated knowledge requires human review before it becomes authoritative context. All declared hosts remain Untested.

A valid ontology or validation report is not production, legal, regulatory, clinical, financial, or compliance certification.

## Trigger

Use for natural-language scope discovery, approved-document extraction, existing-ontology import or extension, and conversational changes to concepts, relationships, hierarchy, or terminology. Require approved sources, unique stable IDs, reviewable provenance, and a contained empty output directory.

## Inputs

- `scope` (runner-required): canonical scope JSON.
- `natural-language`: objectives, boundaries, terminology, and open questions.
- `approved-document`: readable source material approved for extraction.
- `existing-ontology`: a canonical model to import, extend, or compare.
- `conversational`: explicit changes for review rather than silent mutation.

## Procedure

1. Confirm source approval, intended scope, audience, boundaries, and output location. Classify knowledge as `industry-standard`, `organization-specific`, `assumption`, or `unknown`, retain review status and model provenance, and keep proposed, accepted, and rejected provenance statuses distinct.
2. Use AI-assisted extraction only to propose concepts and relationships. Ask about missing boundaries and preserve user wording and nested attributes. Obtain human review before marking proposals accepted.
3. For unsupported documents, stop that extraction and request an approved readable text representation or canonical JSON. Do not infer document contents.
4. Import existing models without discarding IDs, provenance, change history, assumptions, unknowns, or user content. Require an explicit extension version that differs from the base before recording supersession. Extensions store only extension-owned concepts and relationships, parent ontology references with versions, extension provenance, and supersession/change history; compare linked parent versions for parent-impact review.
5. Run the canonical workflow from a source checkout:

   ```sh
   node enterprise/skills/discovery/ontology-generator/scripts/run-workflow.mjs --scope <path> --out <empty-dir>
   ```

   After canonical Kimi Code installation, run from the installation target:

   ```sh
   node .kimi-code/skills/ontology-generator/scripts/run-workflow.mjs --scope <path> --out <empty-dir>
   ```

6. Review the graph, entities, relationships, hierarchy, validation report, and exports. Use **Compare versions** in `ontology.html` to inspect additions, removals, and changes.
7. Perform parent-impact review whenever a parent relationship or hierarchy entry changes. Keep affected domain and initiative models review-required until their owners accept the impact.

## Decision logic

Only a model with no `validateOntology` errors receives a valid report. The runner recursively rejects secret-like content before normalization or artifact creation, then enforces `schemas/ontology.schema.json` with the Ajv-generated validator before semantic validation. Duplicate IDs or normalized names, disconnected concepts, conflicting definitions or constraints, missing provenance, invalid endpoints or directions, cycles, and malformed JSON stop completion. Proposed AI output never overrides accepted knowledge silently. Extension or import conflicts require an explicit user decision.

## Outputs

The runner exclusively creates `scope.json`, `ontology.jsonld`, `ontology.ttl`, `ontology.shacl.ttl`, `ontology.graphml`, `ontology.mmd`, `discovery-context.json`, `discovery-context.md`, `ontology.html`, and `validation.json` inside the requested directory. The HTML editor provides relationship edit/remove controls, changed-relationship comparison, and validated scope download that preserves classification and review metadata. Context selectors support industry, domain, subdomain, initiative, actor, process, and agent role; unsupported selectors and missing IDs fail explicitly. All formats derive from the canonical scope.

## Dependencies

Require `weave.enterprise.discovery-analysis` at `>=1.0.0 <2.0.0` and Node.js 20.19 or newer. No integration, external service, browser storage, or network access is required by the runner or generated editor.

## Error handling

Read `validation.json` and stderr for actionable diagnostics. Correct the identified scope field or JSON syntax and rerun with a new empty directory. A nonempty output causes failure before parsing or writing, preserving valid existing work. Artifact creation uses exclusive writes; a conflict is not overwritten.

## Safety

Use only approved content and keep external writes within declared, approved scopes. Before extraction or sharing, remove credentials, session material, tokens, password fields, token-bearing URLs, and secret values from inputs and generated artifacts. Recursive rejection occurs before normalization and creates no output or secret-bearing diagnostic. The same shared check runs before HTML generation and every editor scope download, surfacing a non-echoing validation error without browser storage or downloaded secrets. If a secret is found, stop distribution, preserve the original source under its existing controls, clean the working copy, and regenerate into a new empty directory. Do not log secrets or silently rewrite accepted user content.

## Examples

`examples/scope.json` is a synthetic healthcare scope with accepted facts, a proposed initiative, provenance, assumptions, unknowns, and hierarchy. `examples/workflow.md` shows installation, invocation, expected artifacts, and review steps.

## Validation

Run `tests/scenarios.json` through the ontology test suite and execute the installed-output acceptance. The acceptance installs through the canonical CLI, copies only installed output, denies source-tree reads and network access, and checks all artifacts and dependency closure. Host compatibility changes require separate real-host evidence.
