#!/usr/bin/env python3
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

FILES = ["01-requirements.json", "02-compliance-matrix.json", "03-architecture.md", "04-estimation.json", "05-vendor-comparison.json", "06-demo-objections.md", "07-technical-proposal.md", "08-approval.md", "validation.json"]
STAGES = ["requirements", "compliance", "architecture", "estimation", "vendor-comparison", "demo-objections", "technical-proposal", "human-approval"]


def main():
    parser = argparse.ArgumentParser(description="Generate a synthetic evidence-backed RFP proposal")
    parser.add_argument("--rfp", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    output = Path(args.out)
    if any((output / name).exists() for name in FILES):
        raise ValueError("Refusing to overwrite proposal artifacts")
    rfp = json.loads(Path(args.rfp).read_text())
    missing = [key for key in ["name", "requirements", "capabilities", "architecture", "estimate", "vendors"] if key not in rfp]
    if missing:
        raise ValueError(f"Missing RFP fields: {', '.join(missing)}")
    ids = [item["id"] for item in rfp["requirements"]]
    for requirement_id in ids:
        claim = rfp["capabilities"].get(requirement_id)
        if not claim or not claim.get("evidence") or claim.get("status") not in ["supported", "partial", "unsupported", "unknown"]:
            raise ValueError(f"Requirement {requirement_id} lacks an evidence-backed compliance disposition")
    output.mkdir(parents=True, exist_ok=True)
    (output / FILES[0]).write_text(json.dumps({"synthetic": True, "requirements": rfp["requirements"], "traceability": {item["id"]: item["source"] for item in rfp["requirements"]}}, indent=2) + "\n")
    matrix = {"items": [{"requirementId": item["id"], **rfp["capabilities"][item["id"]], "certificationInferred": False} for item in rfp["requirements"]]}
    (output / FILES[1]).write_text(json.dumps(matrix, indent=2) + "\n")
    (output / FILES[2]).write_text("# Proposed architecture\n\n" + "\n".join(f"- {component}" for component in rfp["architecture"]["components"]) + "\n\n## Assumptions\n\n" + "\n".join(f"- {item}" for item in rfp["architecture"]["assumptions"]) + "\n")
    estimate = rfp["estimate"]
    subtotal = estimate["engineerDays"] * estimate["dayRateUsd"]
    total = subtotal * (1 + estimate["contingencyPercent"] / 100)
    (output / FILES[3]).write_text(json.dumps({"evidenceType": "estimated", "subtotalUsd": subtotal, "totalUsd": total, "assumptions": estimate, "certificationClaimed": False, "performanceMeasured": False}, indent=2) + "\n")
    (output / FILES[4]).write_text(json.dumps({"vendors": rfp["vendors"], "evidenceType": "supplied synthetic inputs", "recommendation": "Review requirement coverage, cost, and unresolved compliance before selection"}, indent=2) + "\n")
    (output / FILES[5]).write_text("# Demo and objection narrative\n\n- Demonstrate role-based access with synthetic users.\n- Show JSON audit export and disclose that CSV is partial/unimplemented.\n- Availability reporting is a design demonstration, not a measured production availability claim.\n- Unsupported objections remain open for human review.\n")
    (output / FILES[6]).write_text(f"# Technical proposal: {rfp['name']}\n\nThis synthetic draft maps {len(ids)} requirements to supplied evidence, architecture, estimated cost, and vendor alternatives. Partial requirements and assumptions remain visible. No certification, customer reference, production metric, or contractual commitment is inferred.\n")
    (output / FILES[7]).write_text("# Proposal approval: pending\n\nA named human reviewer must approve external claims, architecture, estimates, and unresolved requirements.\n")
    validation = {"schemaVersion": "weave.workflow.execution/v1", "workflowId": "rfp-to-technical-proposal", "status": "PROPOSAL_DRAFT_AWAITING_APPROVAL", "executedAt": datetime.now(timezone.utc).isoformat(), "stages": [{"id": stage, "result": "passed" if stage != "human-approval" else "pending"} for stage in STAGES], "syntheticData": True, "externalWrites": False, "certificationClaimed": False, "productionReady": False, "compatibility": [{"host": host, "status": "Untested"} for host in ["claude-code", "codex", "kimi-code"]], "approval": {"status": "pending", "inferred": False}}
    (output / FILES[8]).write_text(json.dumps(validation, indent=2) + "\n")
    print(json.dumps({"status": validation["status"], "stages": len(STAGES), "output": str(output)}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=__import__("sys").stderr)
        raise SystemExit(1)
