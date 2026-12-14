# WEAVE Enterprise overview

**Task:** WEAVE Task 5.1 — Enterprise capability catalogue
**Date:** 2026-12-12
**Status:** All seven Enterprise workflows implemented as Draft; industry packs are next

## Purpose

WEAVE Enterprise supports Domain Solutions Engineers, Sales Engineers, Solutions Architects, AI Automation Architects, Enterprise AI Engineers, and Technical Consultants.

It connects enterprise discovery, solution design, hands-on engineering, evaluation, and production transition while reusing WEAVE Core rather than duplicating implementation skills.

`enterprise/catalog.json` contains 10 capability categories, 49 proposed generic new-build capabilities, and seven flagship workflows. Twenty-four capabilities and seven workflows are implemented as Draft, with 110 passing tests.

## Edition boundary

Enterprise owns:

- Enterprise discovery, stakeholders, current state, process analysis, and feasibility.
- Solution context, HLD/LLD, components, APIs, events, data flows, security, deployment, and ADRs.
- Agentic and AI solution design with explicit automation-pattern justification.
- POC engineering, reusable connectors, evaluation, business value, presales, and production transition.
- Reusable accelerators and synthetic demonstration assets.

Enterprise does not own:

- General Git, TDD, review, or software-design implementations.
- Forge client/consulting delivery or startup MVP workflows.
- Industry-pack domain content inside implementation skills.
- Unverified customer infrastructure, certifications, metrics, or production claims.

## Solution lifecycle

```mermaid
flowchart LR
    Discovery["Discovery + current state"] --> Requirements["Requirements + NFRs"]
    Requirements --> Architecture["Solution architecture + ADRs"]
    Architecture --> POC["POC + integrations"]
    POC --> Evaluation["Evaluation + business value"]
    Evaluation --> Proposal["Proposal + approval"]
    Proposal --> Transition["Production transition + handover"]

    Core["WEAVE Core"] -. referenced by ID/version .-> Discovery
    Core -.-> Requirements
    Core -.-> Architecture
    Core -.-> POC
    Core -.-> Evaluation
    Core -.-> Transition
```

Customer-facing design and implementation evidence stay connected through durable artifacts. Every transition records facts, assumptions, unknowns, decisions, approvals, and actual execution.

## Agentic and AI principles

For every business problem evaluate:

- Deterministic workflow.
- Rules-based automation.
- Traditional software.
- LLM-assisted processing.
- Single-agent, multi-agent, and hybrid architectures.
- Human approval and escalation.

Agentic architectures require explicit justification, tool contracts, permissions, memory, guardrails, security, observability, recovery, evaluation, and operational-cost evidence. Agents are not the default answer.

## POC and evaluation principles

- Define scope, exclusions, success criteria, and acceptance thresholds before implementation.
- Use synthetic or approved data and label mocked integrations.
- Record real versus simulated behavior and provider calls.
- Evaluate correctness, reliability, latency, throughput, cost, failure handling, security, auditability, and escalation.
- Support ROI/TCO/build-versus-buy with measured results separated from estimates.
- A working demonstration is never proof of production readiness.

## Presales and production transition

Presales must not invent certifications, customer references, product capabilities, or performance metrics. Proposals include requirement traceability, architecture, assumptions, estimation, alternatives, and unresolved objections.

Production transition covers POC-to-production gaps, security, scalability, resilience, deployment, observability, rollback, runbooks, ownership, and handover. It remains distinct from POC success.

## Generic capability backlog

Proposed capabilities are implementation gaps, not external source candidates. Organization-specific operational content and runtimes are excluded rather than relabeled as enterprise-ready. Every future implementation requires neutral provenance, configurable provider contracts, synthetic validation, and explicit ownership approval.

New-build capabilities come from Task 1.3 gaps: discovery, architecture, POC engineering, reusable integrations, evaluation, presales, production transition, and accelerators. They are not represented as migration of existing functionality.

## Current implementation status

All seven Enterprise workflows and 24 implemented skills/integrations are present as Draft capabilities. Six industry packs are also implemented. Current work is release closure only: independent evidence review, explicit host/platform scope, security-reporting setup, frozen-commit regeneration, and final maintainer approval. Generic proposals remain unimplemented and organization-specific operational content stays excluded.
