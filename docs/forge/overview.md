# WEAVE Forge overview

**Task:** WEAVE Task 4.1 — Forge capability catalogue
**Date:** 2026-12-12
**Status:** Consulting, product MVP, and AI feature workflows implemented and Verified (Claude Code and Kimi Code on macOS only); remaining categories are catalogue only

## Purpose

WEAVE Forge is the product and software-delivery edition for full-stack developers, consulting engineers, startup founders, founding engineers, product engineers, and independent consultants.

Forge composes WEAVE Core rather than maintaining another copy of Git, TDD, review, testing, design, context, or integration capabilities. `forge/catalog.json` is the machine-readable catalogue of 12 capability categories and 52 proposed generic new-build capabilities.

## Edition boundary

Forge owns:

- Project discovery and client briefs.
- Requirements, PRDs, user stories, and acceptance criteria.
- Product architecture and MVP delivery.
- Frontend, backend/API, database, and AI application engineering.
- Product-focused testing, security, platform, deployment, and reliability.
- Estimation, proposals, documentation, demonstrations, and client handover.

Forge does not own:

- Enterprise discovery, presales, ROI/TCO, or solution evaluation.
- Enterprise POC and production-transition frameworks.
- Industry-pack domain knowledge.
- Duplicate Core procedures or independent per-host skill copies.

Production-readiness and other Enterprise specializations remain outside Forge unless they share a Core foundation through an approved dependency.

## Composition model

```mermaid
flowchart LR
    Discovery["Discovery + requirements"] --> Architecture["Product + solution architecture"]
    Architecture --> Delivery["Full-stack + AI delivery"]
    Delivery --> Validation["TDD + QA + security"]
    Validation --> Release["Deployment + reliability"]
    Release --> Handover["Documentation + client handover"]

    Core["WEAVE Core"] -. referenced by ID/version .-> Discovery
    Core -.-> Architecture
    Core -.-> Delivery
    Core -.-> Validation
    Core -.-> Release
    Core -.-> Handover
```

A workflow references Core capabilities and declares every required integration, credential, approval, fallback, and acceptance result. A missing tool or integration produces an explicit unavailable result, not fabricated delivery.

## Flagship workflows

### Client brief to production delivery

Brief analysis → clarification → requirements/NFRs → scope and estimation → architecture → scaffolding → implementation planning → TDD delivery → review/QA → deployment planning → documentation and client handover.

The workflow must not promise delivery dates or costs without adequate inputs. Estimates distinguish verified facts from assumptions and include scope exclusions.

### Product idea to MVP

Idea → problem validation → user research → PRD → MVP scope → architecture → development → testing → release → analytics.

Every product does not need AI or microservices. Architecture choices must come from requirements, team constraints, existing stack, and measurable tradeoffs.

### AI feature development

Feasibility and automation-pattern selection → architecture → implementation → evaluation → cost/latency review → release.

Evaluate deterministic workflow, rules, traditional software, LLM assistance, single-agent, multi-agent, and hybrid approaches before choosing an agentic architecture.

## Generic capability backlog

Proposed capabilities are implementation gaps, not external source candidates. Organization-specific operational content and runtimes are excluded. Future work must use neutral provenance, configurable provider contracts, synthetic validation, and explicit ownership approval.

Examples include specification review, diagramming, full-stack delivery, AI application engineering, client delivery, POC-quality evaluation, and product workflows. These must not be presented as preservation of organization-specific functionality.

## Delivery principles

- Reuse Core by stable ID and semantic-version range.
- Respect the target project's existing stack and conventions.
- Keep examples generic and synthetic, with real-versus-mocked integrations labelled.
- Record estimates, assumptions, unknowns, and recommendations separately.
- Require human approval for external writes, deployments, and client-facing commitments.
- Include accessibility, security, failure handling, and operational evidence from the start.
- Demonstrate reproducibility with actual commands and outputs; simulated steps remain labelled.

## Current implementation status

All three Forge workflows and 12 Forge skills are implemented and Verified (Claude Code and Kimi Code on macOS only) capabilities. Canonical examples and retained behavioral fixtures provide local workflow evidence. Current work is release closure only: independent evidence review, explicit host/platform scope, frozen-commit regeneration, and final maintainer approval. Generic proposals remain unimplemented and organization-specific operational content stays excluded.
