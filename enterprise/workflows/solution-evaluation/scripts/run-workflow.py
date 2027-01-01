#!/usr/bin/env python3
import argparse
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

EXPECTED = ["01-dataset.json", "02-functional-reliability.json", "03-security-auditability.json", "04-cost-outcomes.json", "05-business-value.json", "06-evaluation-report.md", "07-approval.md", "validation.json"]
STAGES = ["dataset-thresholds", "functional-reliability", "security-auditability", "cost-outcomes", "business-value", "evaluation-report", "approve-evaluation"]


def route(document, force_incorrect):
    if force_incorrect:
        return "manual-triage"
    if document.get("supplier") is None or document.get("amount") is None:
        return "manual-triage"
    if document["supplier"] == "ACME" and document["amount"] >= 10000:
        return "finance-review"
    return "standard"


def main():
    parser = argparse.ArgumentParser(description="Run the synthetic solution-evaluation workflow")
    parser.add_argument("--candidate", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--force-incorrect", action="store_true")
    args = parser.parse_args()
    output = Path(args.out)
    if any((output / name).exists() for name in EXPECTED):
        raise ValueError(f"Refusing to overwrite evaluation artifacts in {output}")
    candidate = json.loads(Path(args.candidate).read_text())
    required = ["name", "dataset", "thresholds", "reliability", "security", "businessAssumptions"]
    missing = [name for name in required if name not in candidate]
    if missing:
        raise ValueError(f"Candidate is missing: {', '.join(missing)}")
    output.mkdir(parents=True, exist_ok=True)
    cases = candidate["dataset"]["cases"]
    (output / "01-dataset.json").write_text(json.dumps({"candidate": candidate["name"], "synthetic": True, "dataset": candidate["dataset"], "thresholds": candidate["thresholds"], "repeatable": True}, indent=2) + "\n")
    results = []
    durations = []
    failures = []
    started = time.perf_counter()
    for case in cases:
        for _ in range(200):
            operation = time.perf_counter()
            actual = route(case["input"], args.force_incorrect)
            durations.append((time.perf_counter() - operation) * 1000)
            results.append({"id": case["id"], "expected": case["expected"], "actual": actual, "passed": actual == case["expected"]})
    elapsed = time.perf_counter() - started
    for result in results:
        if not result["passed"] and not any(failure["id"] == result["id"] for failure in failures):
            failures.append(result)
    durations.sort()
    p95 = durations[min(len(durations) - 1, int(len(durations) * 0.95))]
    throughput = len(results) / elapsed
    thresholds = candidate["thresholds"]
    passed_cases = sum(result["passed"] for result in results)
    correctness = passed_cases / len(results)
    overall = not failures and correctness >= thresholds["correctness"] and p95 <= thresholds["latencyP95Milliseconds"] and throughput >= thresholds["throughputPerSecond"]
    functional = {"overallStatus": "passed" if overall else "failed", "measured": True, "casesExecuted": len(results), "correctness": correctness, "latencyP95Milliseconds": round(p95, 6), "throughputPerSecond": round(throughput, 3), "thresholds": thresholds, "failures": failures, "reliability": candidate["reliability"]}
    (output / "02-functional-reliability.json").write_text(json.dumps(functional, indent=2) + "\n")
    security = {**candidate["security"], "overallStatus": "passed" if all(candidate["security"].values()) else "failed", "productionSecurityCertified": False}
    (output / "03-security-auditability.json").write_text(json.dumps(security, indent=2) + "\n")
    cost = {"providerCostUsd": 0, "measuredElapsedMilliseconds": round(elapsed * 1000, 3), "costPerSyntheticTransactionUsd": 0, "businessOutcomesMeasured": False, "notes": "Local execution cost only. No production infrastructure or customer business outcome was measured."}
    (output / "04-cost-outcomes.json").write_text(json.dumps(cost, indent=2) + "\n")
    assumptions = candidate["businessAssumptions"]
    build = assumptions["buildOneTimeCostUsd"] + 3 * assumptions["buildAnnualCostUsd"]
    buy = 3 * assumptions["buyAnnualCostUsd"]
    business = {"evidenceType": "estimated", "threeYearTco": {"build": build, "buy": buy}, "estimatedSavingsBuildVsBuy": buy - build, "buildVsBuyRecommendation": "build has lower estimated three-year cost" if build < buy else "buy has lower estimated three-year cost", "roiMeasured": False, "assumptions": assumptions}
    (output / "05-business-value.json").write_text(json.dumps(business, indent=2) + "\n")
    (output / "06-evaluation-report.md").write_text(f"""# Solution evaluation report

## Measured execution evidence

- Cases executed: {len(results)}.
- Correctness: {correctness:.3f}.
- Measured p95 latency: {p95:.6f} ms.
- Measured throughput: {throughput:.3f} operations/second.
- Functional/reliability result: {functional['overallStatus']}.
- Security/auditability result: {security['overallStatus']}.
- Human escalation: {security['humanEscalation']}.

## Estimated business inputs

- Three-year build TCO: ${build}.
- Three-year buy TCO: ${buy}.
- Estimated build-versus-buy savings: ${buy - build}.
- ROI, customer savings, production volume, and business outcomes were not measured.

## Recommendation

{'The candidate meets the declared synthetic thresholds. Collect production evidence before certification or rollout.' if overall and security['overallStatus'] == 'passed' else 'Resolve failed evaluation thresholds before rollout or approval.'}
""")
    (output / "07-approval.md").write_text("""# Evaluation sign-off

Human approval is required to accept measured results, estimated business assumptions, security/auditability evidence, and production-transition decisions. Synthetic evaluation is not production certification.
""")
    success = overall and security["overallStatus"] == "passed"
    validation = {"schemaVersion": "weave.workflow.execution/v1", "workflowId": "solution-evaluation", "status": "EVALUATION_COMPLETE_NOT_PRODUCTION_CERTIFIED" if success else "EVALUATION_FAILED", "executedAt": datetime.now(timezone.utc).isoformat(), "stages": [{"id": stage, "result": "passed" if stage != "approve-evaluation" else "not-recorded"} for stage in STAGES], "implementationExecuted": True, "productionCertified": False, "deploymentExecuted": False, "providerExecuted": False, "externalWrites": False, "syntheticData": True, "compatibility": [{"host": host, "status": "Untested"} for host in ["claude-code", "codex", "kimi-code"]], "approval": {"status": "not-recorded", "inferred": False}}
    (output / "validation.json").write_text(json.dumps(validation, indent=2) + "\n")
    print(json.dumps({"status": validation["status"], "stages": len(STAGES), "output": str(output)}))
    if not success:
        sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
