#!/usr/bin/env python3
import argparse
import importlib.util
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

WORKFLOW_ROOT = Path(__file__).resolve().parents[1]
INSTALL_ROOT = Path(__file__).resolve().parents[4]
TEMPLATE = WORKFLOW_ROOT / "assets" / "poc-template"
INSTALLATION_LOCK = INSTALL_ROOT / ".weave" / "lock.json"
EXPECTED = ["01-scope.md", "02-success-criteria.md", "03-architecture.md", "04-scaffold.md", "05-data.json", "06-integrations.json", "07-implementation.json", "08-test-report.json", "09-evaluation.json", "10-demo-handover.md", "11-approval.md", "validation.json"]
STAGES = ["scope", "success-criteria", "architecture", "scaffolding", "synthetic-data", "integrations", "implementation", "testing", "evaluation", "demo-handover", "approve-poc"]
REQUIRED_TEMPLATE_FILES = ["README.md", "poc.py", "test_poc.py", "data/events.json", "expected.json"]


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


def validate_installation():
    missing_assets = [name for name in REQUIRED_TEMPLATE_FILES if not (TEMPLATE / name).is_file()]
    if missing_assets:
        raise ValueError(f"Required workflow assets are missing: {', '.join(missing_assets)}; expected under {TEMPLATE}")
    if not INSTALLATION_LOCK.is_file():
        raise ValueError(f"Required installation lock is missing: {INSTALLATION_LOCK}; install the workflow through WEAVE before execution")
    try:
        lock = json.loads(INSTALLATION_LOCK.read_text())
        manifest = json.loads((WORKFLOW_ROOT / "capability.json").read_text())
    except (OSError, json.JSONDecodeError) as error:
        raise ValueError(f"Unable to validate the installed workflow: {error}") from error
    capabilities = lock.get("capabilities")
    if not isinstance(capabilities, dict):
        raise ValueError(f"Required capability selection is invalid in {INSTALLATION_LOCK}")
    required = {item["id"] for item in manifest["dependencies"]["capabilities"] if item["required"]}
    required.update(stage["capability"]["id"] for stage in manifest["stages"] if stage["type"] == "capability" and stage["required"])
    missing = sorted(required - set(capabilities))
    if missing:
        raise ValueError(f"Required installed capabilities are missing from {INSTALLATION_LOCK}: {', '.join(missing)}")


def load_poc():
    spec = importlib.util.spec_from_file_location("poc_template", TEMPLATE / "poc.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main():
    parser = argparse.ArgumentParser(description="Run the synthetic problem-to-POC workflow")
    parser.add_argument("--brief", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    validate_installation()
    output = Path(args.out)
    if any((output / name).exists() for name in EXPECTED):
        raise ValueError(f"Refusing to overwrite POC artifacts in {output}")
    sections = parse_brief(Path(args.brief))
    required = ["problem", "users", "desired-outcome", "constraints", "success-criteria", "unknowns"]
    missing = [name for name in required if not sections.get(name)]
    if missing:
        raise ValueError(f"Brief is missing required sections: {', '.join(missing)}")
    output.mkdir(parents=True, exist_ok=True)
    (output / "01-scope.md").write_text(f"""# POC scope and exclusions

## Problem

{sections['problem']}

## Desired outcome

{sections['desired-outcome']}

## Constraints and exclusions

{sections['constraints']}

The POC evaluates a bounded status-summary workflow, not a production dashboard, customer outcome, or integration platform.
""")
    (output / "02-success-criteria.md").write_text(f"""# Success criteria and acceptance thresholds

{sections['success-criteria']}

All criteria require actual evidence. A passing demonstration is not production approval.
""")
    (output / "03-architecture.md").write_text("""# POC architecture

- Local JSON input adapter for synthetic order events.
- Deterministic status-summary function.
- Mock notification provider with no external delivery.
- Unit tests and expected-result comparison.

Production order API, notification provider, retention, volume, security, scaling, resilience, and operations are outside this POC.
""")
    (output / "04-scaffold.md").write_text("""# Scaffold and reproducible setup

The implementation uses `assets/poc-template/` with `poc.py`, `data/events.json`, `expected.json`, `test_poc.py`, and a README. Python standard library is the only runtime requirement.
""")
    (output / "05-data.json").write_text(json.dumps({"synthetic": True, "path": "assets/poc-template/data/events.json", "events": json.loads((TEMPLATE / "data/events.json").read_text())}, indent=2) + "\n")
    (output / "06-integrations.json").write_text(json.dumps({"localJson": {"kind": "real-local-integration", "path": "data/events.json", "executed": True}, "notifications": {"kind": "mocked-external-integration", "providerExecuted": False, "externalDelivery": False}}, indent=2) + "\n")
    poc = load_poc()
    implementation = poc.run()
    (output / "07-implementation.json").write_text(json.dumps(implementation, indent=2) + "\n")
    test = subprocess.run([sys.executable, "-B", str(TEMPLATE / "test_poc.py")], text=True, capture_output=True)
    test_report = {"command": f"python3 -B {TEMPLATE / 'test_poc.py'}", "status": test.returncode, "executed": True, "stdout": test.stdout, "stderr": test.stderr}
    (output / "08-test-report.json").write_text(json.dumps(test_report, indent=2) + "\n")
    expected = json.loads((TEMPLATE / "expected.json").read_text())
    evaluation = {"overallStatus": "passed" if test.returncode == 0 and implementation["summary"] == expected else "failed", "expectedSummary": expected, "actualSummary": implementation["summary"], "unitTestsPassed": test.returncode == 0, "notificationMocked": implementation["notification"]["externalDelivery"] is False, "productionReadinessEvaluated": False}
    (output / "09-evaluation.json").write_text(json.dumps(evaluation, indent=2) + "\n")
    (output / "10-demo-handover.md").write_text("""# POC demo and handover

## Reproduce

```bash
python3 assets/poc-template/poc.py
python3 assets/poc-template/test_poc.py
```

## Included

Synthetic data, local implementation, mocked notification, actual test report, expected-result evaluation, and open production questions.

## Known limitations

No real order API, notification provider, customer data, security, scaling, resilience, deployment, or production readiness was evaluated.
""")
    (output / "11-approval.md").write_text("""# POC sign-off

Human approval is required to accept POC scope and evidence and to decide whether production-transition work is justified. POC success is not production approval.
""")
    validation = {"schemaVersion": "weave.workflow.execution/v1", "workflowId": "problem-to-poc", "status": "POC_COMPLETE_NOT_PRODUCTION_READY" if evaluation["overallStatus"] == "passed" else "POC_EVALUATION_FAILED", "executedAt": datetime.now(timezone.utc).isoformat(), "stages": [{"id": stage, "result": "passed" if stage != "approve-poc" else "not-recorded"} for stage in STAGES], "implementationExecuted": True, "deploymentExecuted": False, "providerExecuted": False, "externalWrites": False, "syntheticData": True, "compatibility": [{"host": host, "status": "Untested"} for host in ["claude-code", "codex", "kimi-code"]], "approval": {"status": "not-recorded", "inferred": False}}
    (output / "validation.json").write_text(json.dumps(validation, indent=2) + "\n")
    print(json.dumps({"status": validation["status"], "stages": len(STAGES), "tests": test.returncode, "output": str(output)}))
    if evaluation["overallStatus"] != "passed":
        sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
