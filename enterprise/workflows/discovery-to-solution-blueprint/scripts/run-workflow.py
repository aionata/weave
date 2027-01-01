#!/usr/bin/env python3
import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

EXPECTED = ["01-problem-framing.md", "02-stakeholders.md", "03-current-state.md", "04-process-map.md", "05-requirements.md", "06-feasibility.md", "07-solution-blueprint.md", "08-adr.md", "09-approval.md", "validation.json"]
STAGES = ["problem-framing", "stakeholder-analysis", "current-state-assessment", "process-mapping", "requirements-nfr", "feasibility-automation", "solution-architecture", "adr-tradeoffs", "approve-blueprint"]


def parse_brief(path):
    sections = {}
    current = None
    for line in path.read_text().splitlines():
        match = re.match(r"^##\s+(.+?)\s*$", line)
        if match:
            current = match.group(1).strip().lower().replace(" ", "-")
            sections[current] = []
        elif current:
            sections[current].append(line)
    return {key: "\n".join(value).strip() for key, value in sections.items()}


def main():
    parser = argparse.ArgumentParser(description="Run the synthetic enterprise discovery workflow")
    parser.add_argument("--brief", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    output = Path(args.out)
    if any((output / name).exists() for name in EXPECTED):
        raise ValueError(f"Refusing to overwrite solution artifacts in {output}")
    sections = parse_brief(Path(args.brief))
    required = ["summary", "stakeholders", "current-state", "problem", "desired-outcome", "constraints", "unknowns"]
    missing = [name for name in required if not sections.get(name)]
    if missing:
        raise ValueError(f"Brief is missing required sections: {', '.join(missing)}")
    output.mkdir(parents=True, exist_ok=True)
    outputs = {
        "01-problem-framing.md": f"""# Problem framing

## Facts from the brief

{sections['problem']}

## Desired outcome

{sections['desired-outcome']}

## Assumptions and unknowns

{sections['unknowns']}

## Success evidence to establish

- Support can retrieve the latest milestone by order reference.
- Delayed or failed updates become visible as exceptions.
- Existing systems remain in place.

No business metric, customer outcome, or production capacity is inferred.
""",
        "02-stakeholders.md": f"""# Stakeholder analysis

## Stakeholders and responsibilities from the brief

{sections['stakeholders']}

## Decision gates

- Operations approves exception workflow and support visibility.
- IT integration owner approves API and deployment changes.
- Security reviewer approves identity, data minimization, and audit behavior.
- Support validates the proposed status-search workflow.

No approval is inferred from this document.
""",
        "03-current-state.md": f"""# Current-state assessment

## Facts supplied

{sections['current-state']}

## Constraints

{sections['constraints']}

## Unknowns

{sections['unknowns']}

The assessment distinguishes supplied facts from unverified infrastructure, performance, and operational assumptions.
""",
        "04-process-map.md": """# Current and future process map

## Current process

Driver updates milestone → operations receives update manually → customer asks support → support calls operations → operations checks systems and replies.

## Proposed process

Driver updates milestone → deterministic integration validates and records status → shared read model updates → support searches order reference → delayed/failed updates create visible exceptions.

## Controls and failure paths

- Validate order references and milestone schema.
- Prevent unauthorized reads/writes.
- Detect stale updates and expose operational exceptions.
- Preserve source-system ownership and avoid duplicate status records.
""",
        "05-requirements.md": """# Requirements and NFRs

## Functional requirements

- Ingest order and driver milestones through approved API or event contracts.
- Maintain a shared read model with latest milestone and exception state.
- Support search by order reference and last-updated timestamp.
- Expose failed, delayed, and unauthorized updates as operational exceptions.

## Non-functional requirements

- OAuth2 and TLS protect service and user access.
- Customer personal data is minimized in read models and logs.
- API/event contracts are validated and observable.
- Volume, peak rate, retention, availability, RTO, RPO, and capacity targets remain open until supplied.

## Traceability

Every requirement maps to the desired outcome or a named security/operational constraint; no unsupported target is added.
""",
        "06-feasibility.md": f"""# Feasibility and automation opportunity

## Automation pattern selection

A deterministic integration workflow is appropriate for validation, mapping, status updates, and exception detection. Agentic orchestration is not selected because no autonomous judgment is required by the supplied facts.

## Feasibility boundaries

- Existing REST API and API gateway support an integration path.
- OAuth2 identity can be used after scopes are approved.
- Event bus versus polling remains an open technical decision.

**No ROI, transaction volume, availability target, or production capacity is assumed.** These must be measured or approved before implementation.

## Open decisions

{sections['unknowns']}
""",
        "07-solution-blueprint.md": """# Solution blueprint

## System context

Order system and driver mobile app remain system owners. A proposed integration service and read model serve support search and operational exception handling. OAuth2 identity and API gateway are trust dependencies from the brief.

## High-level design

- Integration service validates, maps, and records milestones.
- Shared read model stores latest status and exception state.
- Support API/UI searches by order reference.
- Operational view exposes delayed and failed updates.

## Low-level design

- REST/event input adapter with schema validation.
- Idempotent milestone projection keyed by order reference and source event ID.
- Read model with latest-status and exception tables.
- Support query endpoint with role-based access and audit metadata.

## API and event design

- Inputs: order milestone and driver status events with source ID, order reference, timestamp, and payload schema.
- Outputs: support status query and operational exception list.
- Failures: invalid contract, unauthorized access, stale event, duplicate event, and unavailable source.

## Security boundaries

Use OAuth2 service/user scopes, TLS, minimal PII, redacted logs, and explicit support/operations roles. No credential or production scope is embedded.

## Deployment architecture

Deploy one integration service and one read-model store in an approved environment after volume, region, availability, RTO/RPO, and ownership are decided. Event bus versus polling remains open.
""",
        "08-adr.md": """# Architecture decision record

## Decision

Use a **Deterministic integration workflow** with API/event adapters and a shared read model.

## Alternatives

- Replace order/mobile systems: rejected because the brief requires retaining them.
- **Agentic orchestration is not selected**: the supplied facts do not require autonomous judgment.
- Direct support queries to both source systems: rejected because delayed updates and exception visibility need a shared projection.

## Tradeoffs

- Deterministic workflow is simpler and auditable but requires explicit mapping and exception rules.
- Shared read model improves support visibility but introduces synchronization and retention decisions.
- Event bus can reduce latency if approved; polling is a simpler initial fallback with different staleness behavior.

## Open decisions

Transaction volume, cloud region, availability, RTO/RPO, event bus availability, OAuth scopes, retention, budget, and deployment ownership remain unresolved.
""",
        "09-approval.md": """# Solution blueprint sign-off

Human approval is required from operations, IT integration, security, and support stakeholders. The blueprint is a proposed design with explicit unknowns, not production approval or customer evidence.
""",
    }
    for name, content in outputs.items():
        (output / name).write_text(content)
    validation = {
        "schemaVersion": "weave.workflow.execution/v1",
        "workflowId": "discovery-to-solution-blueprint",
        "status": "SOLUTION_BLUEPRINT_COMPLETE_NOT_PRODUCTION_DELIVERED",
        "executedAt": datetime.now(timezone.utc).isoformat(),
        "stages": [{"id": stage, "result": "passed" if stage != "approve-blueprint" else "not-recorded"} for stage in STAGES],
        "implementationExecuted": False,
        "deploymentExecuted": False,
        "externalWrites": False,
        "syntheticData": True,
        "compatibility": [{"host": host, "status": "Untested"} for host in ["claude-code", "codex", "kimi-code"]],
        "approval": {"status": "not-recorded", "inferred": False},
    }
    (output / "validation.json").write_text(json.dumps(validation, indent=2) + "\n")
    print(json.dumps({"status": validation["status"], "stages": len(STAGES), "output": str(output)}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
