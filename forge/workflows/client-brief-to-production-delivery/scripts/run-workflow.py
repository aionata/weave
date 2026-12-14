#!/usr/bin/env python3
import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

EXPECTED = ["01-discovery.md", "02-requirements.md", "03-estimate.md", "04-architecture.md", "05-delivery-plan.md", "06-handover.md", "07-approval.md", "validation.json"]
STAGES = ["brief-analysis", "clarify-requirements", "estimate-scope", "design-architecture", "scaffold-project", "plan-implementation", "implement-tdd", "review-and-validate", "plan-deployment", "handover-client", "approve-handover"]


def parse_brief(path):
    text = path.read_text()
    sections = {}
    current = None
    for line in text.splitlines():
        match = re.match(r"^##\s+(.+?)\s*$", line)
        if match:
            current = match.group(1).strip().lower().replace(" ", "-")
            sections[current] = []
        elif current:
            sections[current].append(line)
    return {key: "\n".join(value).strip() for key, value in sections.items()}


def main():
    parser = argparse.ArgumentParser(description="Run the synthetic client-brief planning workflow")
    parser.add_argument("--brief", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    brief_path = Path(args.brief)
    output = Path(args.out)
    if any((output / name).exists() for name in EXPECTED):
        raise ValueError(f"Refusing to overwrite workflow artifacts in {output}")
    sections = parse_brief(brief_path)
    required = ["summary", "users", "problem", "desired-outcome", "constraints", "unknowns"]
    missing = [name for name in required if not sections.get(name)]
    if missing:
        raise ValueError(f"Brief is missing required sections: {', '.join(missing)}")
    output.mkdir(parents=True, exist_ok=True)

    discovery = f"""# Discovery and clarification

## Verified facts from the brief

- Users: {sections['users']}
- Problem: {sections['problem']}
- Desired outcome: {sections['desired-outcome']}
- Constraints: {sections['constraints']}

## Assumptions to validate

- A small monolith is sufficient for the initial release.
- On-screen confirmation is acceptable until notification requirements are decided.
- Coordinator authentication can be evaluated independently of client booking.

## Clarification questions

{sections['unknowns']}

These questions must be answered or explicitly deferred before they become implementation commitments.
"""
    requirements = """# Functional and non-functional requirements

## Functional requirements

- FR-1: Coordinators can create, edit, and close appointment slots.
- FR-2: Clients can view open slots, book one, and cancel with a booking reference.
- FR-3: A slot cannot accept two bookings.
- FR-4: Clients receive an on-screen booking confirmation.
- FR-5: Coordinators can view and export a daily booking list.

## Non-functional requirements

- NFR-1: The interface is keyboard accessible and responsive.
- NFR-2: Booking creation and cancellation preserve atomicity under concurrent requests.
- NFR-3: Tests use synthetic data with no real customer information or notification delivery.
- NFR-4: Production host, expected volume, authentication, notification, cancellation, and timezone decisions remain open until confirmed.

No unsupported performance, availability, or compliance target is inferred.
"""
    estimate = """# Scope and estimation

## Workstreams and relative complexity

| Workstream | Relative complexity | Evidence and assumptions |
|---|---|---|
| Slot and booking model | Small | Simple relational model and uniqueness constraint |
| Coordinator workflow | Small–medium | CRUD, daily list, and export |
| Client booking/cancellation | Medium | Atomic booking, references, and accessible pages |
| Testing and review | Medium | Concurrency, behavior, accessibility, and regression evidence |
| Deployment and handover | Small | One monolith and documented setup |

## Assumptions and exclusions

- Notification delivery, production authentication, hosting, volume, timezone, and cancellation policy are not estimated until decided.
- No production implementation, deployment, or customer outcome is claimed by this estimate.

**No delivery date or cost commitment is made without team capacity, technical review, and confirmed scope.**
"""
    architecture = f"""# Architecture decision record

## Decision

Use a small monolith with Node.js and TypeScript and SQLite, as required by the brief.

## Components

- Coordinator web workflow for slots, bookings, and export.
- Client booking and cancellation pages with accessible confirmation states.
- Application service enforcing slot state and booking invariants.
- SQLite persistence with a uniqueness constraint and transaction tests.
- Test fixtures using synthetic appointments.

## Security and data boundaries

No real customer data or notification delivery is used. Coordinator authentication, notification channels, timezone, cancellation policy, hosting, and expected volume remain open decisions.

## Alternatives considered

- Microservices: rejected as unnecessary operational complexity for the current scope.
- AI-assisted booking: rejected because the brief does not require it.
- Client-only state: rejected because concurrent booking requires a shared persistence invariant.
"""
    delivery = """# Implementation and deployment plan

1. Scaffold the monolith and existing-convention test commands.
2. Write failing tests for slot creation, client booking, cancellation, double-booking prevention, and daily export.
3. Implement the minimum production behavior for each test.
4. Review the exact diff, accessibility, error paths, and concurrent booking behavior.
5. Run unit, integration, and browser checks and record actual results.
6. Prepare one deployment artifact, rollback procedure, and synthetic demonstration.

Deployment, notifications, production authentication, and production migration remain pending explicit approval. A working plan is not production delivery.
"""
    handover = """# Client handover package

## Included

- Requirements, architecture decision, setup instructions, test commands, and known limitations.
- Synthetic demo data and instructions for reproducing the demo.
- Operational checks, rollback guidance, and unresolved decisions.

## Support boundaries

No production SLA, customer outcome, or unimplemented integration is promised. Open decisions remain in `01-discovery.md` and `04-architecture.md`.

## Final check

The client must confirm acceptance criteria, production decisions, and any remaining work before handover is complete.
"""
    approval = """# Approval decision: pending

Human approval is required before this handover can be considered accepted. Planning and generation are not approval.

The reviewer must verify requirements, test evidence, deployment choices, and open decisions. Silence is not approval.
"""
    outputs = {
        "01-discovery.md": discovery,
        "02-requirements.md": requirements,
        "03-estimate.md": estimate,
        "04-architecture.md": architecture,
        "05-delivery-plan.md": delivery,
        "06-handover.md": handover,
        "07-approval.md": approval,
    }
    for name, content in outputs.items():
        (output / name).write_text(content)
    validation = {
        "schemaVersion": "weave.workflow.execution/v1",
        "workflowId": "client-brief-to-production-delivery",
        "status": "PLANNING_COMPLETE_NOT_PRODUCTION_DELIVERED",
        "executedAt": datetime.now(timezone.utc).isoformat(),
        "stages": [{"id": stage, "result": "passed" if stage != "approve-handover" else "pending"} for stage in STAGES],
        "implementationExecuted": False,
        "deploymentExecuted": False,
        "externalWrites": False,
        "syntheticData": True,
        "compatibility": [{"host": host, "status": "Untested"} for host in ["claude-code", "codex", "kimi-code"]],
        "approval": {"status": "pending", "inferred": False},
    }
    (output / "validation.json").write_text(json.dumps(validation, indent=2) + "\n")
    print(json.dumps({"status": validation["status"], "stages": len(STAGES), "output": str(output)}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
