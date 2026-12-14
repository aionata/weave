#!/usr/bin/env python3
import argparse
import json
import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SKIP = {".git", "node_modules", "dist", ".DS_Store"}
PRIVATE_KEY = re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")
PROVIDER_TOKEN = re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9]{20,})\b")
ASSIGNMENT = re.compile(r"(?i)\b(?:api[_-]?key|access[_-]?token|secret|password)\b\s*[:=]\s*['\"]([^'\"]+)['\"]")
SAFE = re.compile(r"(?i)^(?:synthetic|example|placeholder|dummy|test|your[-_]|changeme|redacted|\$\{?process\.env)")


def scan_text(text):
    findings = []
    if PRIVATE_KEY.search(text):
        findings.append("private-key")
    if PROVIDER_TOKEN.search(text):
        findings.append("provider-token")
    for match in ASSIGNMENT.finditer(text):
        if not SAFE.match(match.group(1)):
            findings.append("credential-assignment")
    return findings


def files(root):
    for path in root.rglob("*"):
        if path.is_file() and not any(part in SKIP for part in path.relative_to(root).parts):
            yield path


def main():
    parser = argparse.ArgumentParser(description="Scan WEAVE text files for likely secrets")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "fixture.txt"
            path.write_text("api_key = '" + "live-" + "not-a-real-secret-value" + "'\n")
            detected = bool(scan_text(path.read_text()))
        print(json.dumps({"fixtureDetected": detected, "fixtureWasSynthetic": True}))
        return 0 if detected else 1
    findings = []
    for path in files(ROOT):
        try:
            text = path.read_text()
        except (UnicodeDecodeError, OSError):
            continue
        for kind in scan_text(text):
            findings.append({"path": str(path.relative_to(ROOT)), "kind": kind})
    if findings:
        print(json.dumps({"findings": findings}, indent=2), file=sys.stderr)
        return 1
    print(json.dumps({"secretsDetected": 0, "scanType": "heuristic", "securityCertified": False}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
