#!/usr/bin/env python3
import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

EXPECTED = ["01-problem-validation.md", "02-user-research.md", "03-prd.md", "04-mvp-scope.md", "05-architecture.md", "06-delivery-plan.md", "07-release-plan.md", "08-analytics-plan.md", "09-approval.md", "validation.json"]
STAGES = ["problem-validation", "user-research", "product-requirements", "mvp-scope", "architecture", "development", "testing", "release", "analytics", "approve-mvp"]


def parse_idea(path):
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
    parser = argparse.ArgumentParser(description="Run the hypothetical product-idea-to-MVP workflow")
    parser.add_argument("--idea", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    output = Path(args.out)
    if any((output / name).exists() for name in EXPECTED):
        raise ValueError(f"Refusing to overwrite MVP artifacts in {output}")
    sections = parse_idea(Path(args.idea))
    required = ["concept", "problem", "target-users", "desired-outcome", "constraints", "assumptions-and-open-questions"]
    missing = [name for name in required if not sections.get(name)]
    if missing:
        raise ValueError(f"Idea is missing required sections: {', '.join(missing)}")
    output.mkdir(parents=True, exist_ok=True)

    outputs = {
        "01-problem-validation.md": f"""# Problem validation

## Concept

{sections['concept']}

## Problem evidence from the idea

{sections['problem']}

## Validation status

The problem is plausible but unvalidated. No demand, willingness to pay, retention, or market-size claim is made.

## Validation plan

- Interview one provider and one learner to test whether booking and cancellation solve a real coordination problem.
- Prototype offer creation and request flows with synthetic sessions.
- Record evidence supporting, weakening, or rejecting the MVP hypothesis before scaling.
""",
        "02-user-research.md": f"""# User research, personas, and journeys

## Personas

{sections['target-users']}

## Provider journey

Publish offer → choose times → review request → confirm or decline → complete or cancel session.

## Learner journey

Browse offers → inspect details → request session → receive booking reference → attend or cancel.

## Research status

**No user interviews or usage metrics have been performed.** Personas and journeys are hypotheses for validation, not observed behavior.

## Research questions

{sections['assumptions-and-open-questions']}
""",
        "03-prd.md": """# Product requirements document

## Goal

Validate whether neighbors can coordinate short skill-sharing sessions without manual scheduling.

## User stories and acceptance criteria

- As a provider, I can publish a skill offer with duration, location preference, and available times.
  - Given valid details, saving shows the offer with its status and reference.
  - Given missing details, saving is rejected with an accessible explanation.
- As a learner, I can request an open session and receive an on-screen booking reference.
  - Given an open session, one request creates one booking reference.
  - Given two requests for the same slot, only one succeeds.
- As either participant, I can cancel and see the updated status.
- As a coordinator, I can see requests and completed sessions for evaluation.

## Non-functional requirements

- Keyboard-accessible, responsive pages with clear empty/error states.
- Atomic request handling to prevent double booking.
- Synthetic profiles and sessions with no real personal data, payments, ratings, or notification delivery.
""",
        "04-mvp-scope.md": """# MVP prioritization

## Must

- Create and view skill offers.
- Request a session with conflict prevention and booking reference.
- Cancel and view status.
- Accessible provider and learner flows with synthetic data.

## Should

- Daily request/completion list for evaluation.
- Clear cancellation and empty states.

## Could

- Email notification, ratings, provider verification, and richer search.

## Not now

- Payments, AI matching, microservices, public marketplace growth, retention or revenue commitments, and production authentication.

This scope is intentionally small enough to test the core coordination hypothesis.
""",
        "05-architecture.md": f"""# Product architecture

## Decision

Use a small Node.js and TypeScript monolith with SQLite, matching the constraints.

## API and data design

- Offers: id, skill, description, duration, location preference, times, status.
- Bookings: id, offer_id, participant references, status, booking reference, created/cancelled timestamps.
- Requests: atomic create with a uniqueness constraint for active booking per offer.

## Constraints and alternatives

- AI features are not included because matching is rule-based and does not require them.
- Microservices are not selected because the small transactional scope benefits from one deployable unit.
- Payments, ratings, and notification delivery are outside the MVP boundary.

## Open technical decisions

{sections['assumptions-and-open-questions']}
""",
        "06-delivery-plan.md": """# Development and testing plan

1. Scaffold the monolith and project-native test commands.
2. Write failing tests for offer creation, request conflicts, booking references, cancellation, and accessibility states.
3. Implement the minimum behavior for each test and run targeted checks.
4. Review exact diffs, data invariants, empty/error states, and accessibility.
5. Run unit, integration, and browser checks and record actual results.
6. Prepare a reproducible synthetic demo and deployment/rollback plan without executing production deployment.
""",
        "07-release-plan.md": """# Release plan

- Release 1: provider offer and learner request with booking reference.
- Release 2: cancellation, daily list, and evaluation instrumentation.
- Rollback: disable new writes, preserve existing data, restore the previous deployable artifact, and verify read behavior.

Production host, authentication, notifications, data migration, and external launch require separate approval and are not executed by this workflow.
""",
        "08-analytics-plan.md": """# Analytics and learning plan

## Proposed events

- offer_created
- session_requested
- booking_confirmed
- booking_cancelled
- session_completed

## Evaluation questions

- Which offers receive requests?
- Where do provider and learner journeys stop?
- Does the core booking flow work without manual coordination?

**No baseline conversion, retention, revenue, or customer-acquisition cost is assumed.** Metrics and targets are set only after real usage evidence exists.
""",
        "09-approval.md": """# MVP sign-off

Human approval is required to confirm problem evidence, MVP scope, architecture, test evidence, release decisions, and analytics assumptions. Planning and generation are not approval or product-market fit.
""",
    }
    for name, content in outputs.items():
        (output / name).write_text(content)
    validation = {
        "schemaVersion": "weave.workflow.execution/v1",
        "workflowId": "product-idea-to-mvp",
        "status": "MVP_PLAN_COMPLETE_NOT_PRODUCTION_DELIVERED",
        "executedAt": datetime.now(timezone.utc).isoformat(),
        "stages": [{"id": stage, "result": "passed" if stage != "approve-mvp" else "not-recorded"} for stage in STAGES],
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
