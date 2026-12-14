#!/usr/bin/env python3
import argparse
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def canonical_capability(identifier):
    matches = []
    for edition in ["core", "forge", "enterprise"]:
        for path in (ROOT / edition).rglob("capability.json"):
            manifest = json.loads(path.read_text())
            if manifest["id"] == identifier:
                matches.append(manifest)
    if len(matches) != 1:
        raise ValueError(f"Expected one canonical capability {identifier}, found {len(matches)}")
    return matches[0]


def main():
    parser = argparse.ArgumentParser(description="Capture one behavioral execution without upgrading compatibility")
    parser.add_argument("--capability", required=True)
    parser.add_argument("--scenario", required=True)
    parser.add_argument("--input-fixture")
    parser.add_argument("--evidence-level", choices=["local-runner", "installed-output", "ai-host"], required=True)
    parser.add_argument("--host")
    parser.add_argument("--host-version")
    parser.add_argument("--adapter-version")
    parser.add_argument("--model")
    parser.add_argument("--limitation", action="append", default=[])
    parser.add_argument("--out", required=True)
    parser.add_argument("--expect-exit", type=int, default=0)
    parser.add_argument("--expect-stdout", action="append", default=[])
    parser.add_argument("--expect-stderr", action="append", default=[])
    parser.add_argument("--command", nargs=argparse.REMAINDER, required=True)
    args = parser.parse_args()
    if not args.command:
        raise ValueError("A command is required")
    if args.evidence_level == "ai-host":
        raise ValueError("AI-host evidence is unsupported through this generic command wrapper; use a separately reviewed actual host invocation")
    capability = canonical_capability(args.capability)
    started = datetime.now(timezone.utc)
    try:
        completed = subprocess.run(args.command, text=True, capture_output=True)
        exit_status = completed.returncode
        stdout = completed.stdout
        stderr = completed.stderr
        execution_error = None
    except OSError as error:
        exit_status = None
        stdout = ""
        stderr = ""
        execution_error = str(error)
    assertions = [{"name": "exit-status", "expected": args.expect_exit, "actual": exit_status, "passed": exit_status == args.expect_exit}]
    for expected in args.expect_stdout:
        assertions.append({"name": "stdout-contains", "expected": expected, "passed": expected in stdout})
    for expected in args.expect_stderr:
        assertions.append({"name": "stderr-contains", "expected": expected, "passed": expected in stderr})
    passed = all(item["passed"] for item in assertions)
    evidence = {
        "schemaVersion": "weave.behavioral-evidence/v1",
        "capability": {"id": capability["id"], "version": capability["version"], "kind": capability["kind"]},
        "scenario": args.scenario,
        "inputFixture": args.input_fixture,
        "evidenceLevel": args.evidence_level,
        "host": {"host": args.host, "hostVersion": args.host_version, "adapterVersion": args.adapter_version, "model": args.model},
        "execution": {"command": args.command, "exitStatus": exit_status, "startedAt": started.isoformat(), "durationMilliseconds": round((datetime.now(timezone.utc) - started).total_seconds() * 1000, 3)},
        "expected": {"exitStatus": args.expect_exit, "stdoutContains": args.expect_stdout, "stderrContains": args.expect_stderr},
        "actual": {"exitStatus": exit_status, "stdout": stdout, "stderr": stderr, "error": execution_error},
        "functionalAssertions": assertions,
        "result": "passed" if passed else "failed",
        "aiHostExecution": False,
        "compatibilityStatus": "Untested",
        "limitations": args.limitation,
    }
    output = Path(args.out)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("x") as report:
        report.write(json.dumps(evidence, indent=2) + "\n")
    print(json.dumps({"result": evidence["result"], "evidenceLevel": args.evidence_level, "capability": capability["id"], "output": str(output)}))
    return 0 if passed else 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1)
