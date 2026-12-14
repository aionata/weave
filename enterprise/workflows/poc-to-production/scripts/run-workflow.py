#!/usr/bin/env python3
import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

FILES = ["01-gap-analysis.json", "02-security-scalability.json", "03-resilience-deployment.json", "04-observability-rollback.json", "05-runbook.md", "06-handover.json", "07-approval.md", "validation.json"]
STAGES = ["gap-analysis", "security-scalability", "resilience-deployment", "observability-rollback", "runbook", "handover", "human-approval"]


def main():
    parser = argparse.ArgumentParser(description="Generate a synthetic POC-to-production transition assessment")
    parser.add_argument("--poc", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    output = Path(args.out)
    if any((output / name).exists() for name in FILES):
        raise ValueError("Refusing to overwrite transition artifacts")
    poc = json.loads(Path(args.poc).read_text())
    missing = [key for key in ["name", "poc", "controls", "evidence"] if key not in poc]
    if missing:
        raise ValueError(f"Missing POC fields: {', '.join(missing)}")
    if any(key not in poc["evidence"] for key in ["loadTest", "rollbackTest", "securityReview"]):
        raise ValueError("Missing required production evidence gates")
    output.mkdir(parents=True, exist_ok=True)
    gates = []
    for key, label in [("loadTest", "load-test"), ("rollbackTest", "rollback-test"), ("securityReview", "security-review")]:
        evidence = poc["evidence"][key]
        gates.append({"gate": label, "passed": evidence.get("executed") is True and bool(evidence.get("report")), "evidence": evidence.get("report")})
    open_gaps = [gate["gate"] for gate in gates if not gate["passed"]]
    if poc["poc"].get("integrations") == "mocked":
        open_gaps.append("real-integration-verification")
    (output / FILES[0]).write_text(json.dumps({"pocDemoPassed": poc["poc"].get("demoPassed") is True, "productionReady": False, "gates": gates, "openGaps": open_gaps}, indent=2) + "\n")
    controls = poc["controls"]
    (output / FILES[1]).write_text(json.dumps({"securityControls": {key: controls[key] for key in ["authentication", "authorization", "encryption"]}, "capacityTargetPerSecond": controls["capacityTargetPerSecond"], "securityReview": poc["evidence"]["securityReview"], "loadTest": poc["evidence"]["loadTest"], "certified": False}, indent=2) + "\n")
    (output / FILES[2]).write_text(json.dumps({"deploymentStrategy": controls["deploymentStrategy"], "deploymentExecuted": False, "resilienceEvidence": "Planning only; production failure injection remains required", "externalWrites": False}, indent=2) + "\n")
    (output / FILES[3]).write_text(json.dumps({"dashboards": controls["dashboards"], "alerts": controls["alerts"], "rollbackTest": poc["evidence"]["rollbackTest"], "rollbackExecuted": False}, indent=2) + "\n")
    (output / FILES[4]).write_text(f"# Operational runbook\n\n- Owner: {controls['owner']}\n- On-call: {controls['onCall']}\n- Inspect latency and error-rate dashboards.\n- Escalate error-budget or queue-depth alerts.\n- Execute the approved rollback procedure only after authorization.\n- Open transition gates: {', '.join(open_gaps) if open_gaps else 'none in synthetic plan; human approval still pending'}.\n")
    ready = not open_gaps
    handover = {"productionReady": False, "eligibleForHumanReadinessReview": ready, "openGaps": open_gaps, "approval": {"status": "pending", "inferred": False}, "pocIsNotProductionEvidence": True}
    (output / FILES[5]).write_text(json.dumps(handover, indent=2) + "\n")
    (output / FILES[6]).write_text("# Production approval: pending\n\nNamed operations, security, and service owners must review real evidence and approve any production transition. This runner performs no deployment.\n")
    status = "TRANSITION_PLAN_COMPLETE_AWAITING_APPROVAL" if ready else "TRANSITION_BLOCKED"
    validation = {"schemaVersion": "weave.workflow.execution/v1", "workflowId": "poc-to-production", "status": status, "executedAt": datetime.now(timezone.utc).isoformat(), "stages": [{"id": stage, "result": "pending" if stage == "human-approval" else "passed"} for stage in STAGES], "syntheticData": True, "productionReady": False, "deploymentExecuted": False, "externalWrites": False, "compatibility": [{"host": host, "status": "Untested"} for host in ["claude-code", "codex", "kimi-code"]], "approval": {"status": "pending", "inferred": False}}
    (output / FILES[7]).write_text(json.dumps(validation, indent=2) + "\n")
    print(json.dumps({"status": status, "stages": len(STAGES), "output": str(output)}))
    if not ready:
        sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
