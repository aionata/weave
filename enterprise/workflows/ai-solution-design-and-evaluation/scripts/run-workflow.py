#!/usr/bin/env python3
import argparse
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

EXPECTED = ["01-pattern-selection.md", "02-agent-design.md", "03-orchestration-memory.md", "04-guardrails.md", "05-evaluation.json", "06-cost-observability.json", "07-approval.md", "validation.json"]
STAGES = ["pattern-selection", "responsibilities-tools", "orchestration-memory", "guardrails-human-approval", "evaluation", "cost-observability", "approve-ai-solution"]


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


def route(document, force_incorrect):
    if force_incorrect:
        return "manual-triage", "forced incorrect evaluation"
    if not document.get("supplier") or document.get("amount") is None:
        return "manual-triage", "missing supplier or amount"
    if document["supplier"] == "ACME" and document["amount"] >= 10000:
        return "finance-review", "ACME amount >= 10000"
    return "standard", "complete record below finance-review rule"


def main():
    parser = argparse.ArgumentParser(description="Run the synthetic AI solution design/evaluation workflow")
    parser.add_argument("--brief", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--force-incorrect", action="store_true")
    args = parser.parse_args()
    started = time.perf_counter()
    output = Path(args.out)
    if any((output / name).exists() for name in EXPECTED):
        raise ValueError(f"Refusing to overwrite AI solution artifacts in {output}")
    sections = parse_brief(Path(args.brief))
    required = ["problem", "users", "desired-outcome", "constraints", "known-rules", "unknowns"]
    missing = [name for name in required if not sections.get(name)]
    if missing:
        raise ValueError(f"Brief is missing required sections: {', '.join(missing)}")
    output.mkdir(parents=True, exist_ok=True)
    (output / "01-pattern-selection.md").write_text("""# Automation pattern selection

## Decision

**Deterministic workflow is selected** because the supplied routing rules are complete, bounded, and explainable.

## Alternatives evaluated

- Rules-based automation: suitable for supplier and amount predicates, wrapped by the deterministic workflow.
- Traditional software: sufficient for state, idempotency, and audit storage.
- LLM-assisted processing: not justified because no unstructured interpretation is required.
- **Single-agent and multi-agent architectures are not selected**: autonomous judgment and collaboration are not needed.
- Hybrid architecture: unnecessary until new requirements justify model-assisted interpretation.
- Human approval and escalation remain mandatory for finance-review and ambiguous outcomes.

No agentic architecture is justified by the current evidence.
""")
    (output / "02-agent-design.md").write_text("""# Agent responsibilities and tool contracts

**No agent role is created.** Deterministic routing, idempotency, and audit code own the example.

## Future agent contract boundary

If later requirements justify an agent, define responsibility, allowed tools, inputs/outputs, permissions, human escalation, and prohibited actions before implementation. An agent must not approve finance outcomes or call external systems without approval.

Current tools are deterministic validation, routing, idempotency lookup, and audit recording; no external provider tools are present.
""")
    (output / "03-orchestration-memory.md").write_text("""# Orchestration, memory, and recovery

- Validate document metadata.
- Look up document ID for idempotent replay.
- Apply the routing rule and record the explanation.
- Persist an audit event and return the decision.
- Route missing/ambiguous fields to manual triage.

No persistent agent memory is needed. Recovery resumes from the document ID and recorded audit state without repeating external writes.
""")
    (output / "04-guardrails.md").write_text("""# Guardrails, security, and human escalation

- **Human approval** is required before posting finance-review outcomes.
- Missing or ambiguous fields always route to manual triage.
- Supplier, amount, document ID, and decision are validated and audited without real customer data.
- No autonomous approval, external posting, model/provider call, or destructive operation is allowed.
- Operational metrics include route counts, manual-triage rate, failure rate, and replay count.

Unknown production roles, volume, retention, fraud checks, currencies, and notification integration remain open.
""")
    cases = [
        {"id": "high-value-acme", "document": {"id": "D1", "supplier": "ACME", "amount": 12000}, "expected": "finance-review"},
        {"id": "standard", "document": {"id": "D2", "supplier": "OTHER", "amount": 500}, "expected": "standard"},
        {"id": "missing-fields", "document": {"id": "D3", "supplier": None, "amount": None}, "expected": "manual-triage"},
    ]
    evaluations = []
    failures = []
    for case in cases:
        actual, explanation = route(case["document"], args.force_incorrect)
        passed = actual == case["expected"]
        evaluations.append({**case, "actual": actual, "explanation": explanation, "passed": passed})
        if not passed:
            failures.append({"id": case["id"], "expected": case["expected"], "actual": actual})
    overall = "failed" if failures else "passed"
    (output / "05-evaluation.json").write_text(json.dumps({"overallStatus": overall, "cases": evaluations, "failures": failures, "evaluationIncludes": ["routing correctness", "ambiguous input", "human review route"], "productionProviderExecuted": False}, indent=2) + "\n")
    (output / "06-cost-observability.json").write_text(json.dumps({"measuredElapsedMilliseconds": round((time.perf_counter() - started) * 1000, 3), "providerCostUsd": 0, "auditEvents": [{"documentId": case["document"]["id"], "expected": case["expected"]} for case in cases], "metrics": ["route-count", "manual-triage-rate", "failure-rate", "replay-count"], "notes": "Runtime is measured locally. No provider cost, transaction volume, or production budget is assumed."}, indent=2) + "\n")
    (output / "07-approval.md").write_text("""# AI solution sign-off

Human approval is required to confirm automation pattern, guardrails, evaluation evidence, operational cost, production roles, and integration decisions. Synthetic evaluation is not production approval.
""")
    validation = {"schemaVersion": "weave.workflow.execution/v1", "workflowId": "ai-solution-design-and-evaluation", "status": "AI_SOLUTION_DESIGN_COMPLETE_NOT_PRODUCTION_DELIVERED" if not failures else "EVALUATION_FAILED", "executedAt": datetime.now(timezone.utc).isoformat(), "stages": [{"id": stage, "result": "passed" if stage != "approve-ai-solution" else "not-recorded"} for stage in STAGES], "implementationExecuted": True, "productionImplementationExecuted": False, "deploymentExecuted": False, "providerExecuted": False, "externalWrites": False, "syntheticData": True, "compatibility": [{"host": host, "status": "Untested"} for host in ["claude-code", "codex", "kimi-code"]], "approval": {"status": "not-recorded", "inferred": False}}
    (output / "validation.json").write_text(json.dumps(validation, indent=2) + "\n")
    print(json.dumps({"status": validation["status"], "stages": len(STAGES), "failures": len(failures), "output": str(output)}))
    if failures:
        sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
