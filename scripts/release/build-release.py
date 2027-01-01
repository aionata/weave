#!/usr/bin/env python3
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def assert_manifest_contained(path):
    capability_root = path.parent.resolve()
    try:
        actual = path.resolve(strict=True)
    except OSError as error:
        raise ValueError(f"Capability manifest symlink is broken or cyclic: {path}") from error
    if not actual.is_relative_to(capability_root):
        raise ValueError(f"Capability manifest escapes its capability directory: {path}")


def load_current(current_path, version):
    if not current_path.exists():
        return None
    evidence = json.loads(current_path.read_text())
    if evidence.get("schemaVersion") != "weave.gate-a-current-evidence/v1":
        raise ValueError("Current Gate A evidence has an unsupported schema")
    source = evidence["sourceIdentity"]
    if not isinstance(source.get("status"), str) or source.get("gitCommit") is not None and not isinstance(source["gitCommit"], str):
        raise ValueError("Current Gate A source identity is malformed")
    candidate = evidence["candidate"]
    if candidate["version"] != version or not isinstance(candidate["files"], int) or candidate["files"] < 0:
        raise ValueError("Current Gate A candidate identity is malformed")
    if not isinstance(candidate["sha256"], str) or len(candidate["sha256"]) != 64 or any(c not in "0123456789abcdef" for c in candidate["sha256"]):
        raise ValueError("Current Gate A candidate hash is malformed")
    toolchain = evidence["toolchain"]
    if any(not isinstance(toolchain.get(name), str) for name in ["node", "npm", "python", "typescript"]):
        raise ValueError("Current Gate A toolchain record is incomplete")
    validation = evidence["validation"]
    if not isinstance(validation.get("command"), str) or not isinstance(validation.get("runs"), list) or not validation["runs"]:
        raise ValueError("Current Gate A execution record is missing runs")
    for run in validation["runs"]:
        counts = [run.get(name) for name in ["tests", "pass", "fail", "cancelled", "skipped", "todo"]]
        if any(type(value) is not int or value < 0 for value in counts):
            raise ValueError("Current Gate A test counts must be nonnegative integers")
        if run["tests"] != run["pass"] + run["fail"] + run["cancelled"] + run["skipped"] + run["todo"]:
            raise ValueError("Current Gate A test counts are inconsistent")
        if type(run.get("exit")) is not int or not isinstance(run.get("recordedAt"), str) or not isinstance(run.get("environment"), str):
            raise ValueError("Current Gate A run metadata is incomplete")
    return evidence


def validation_summary(current, current_reference):
    if current is None:
        return "No current Gate A execution record is available. Historical evidence remains separate and no current test count is inferred."
    validation = current["validation"]
    latest = validation["runs"][-1]
    all_passed = all(run["exit"] == 0 and run["fail"] == 0 and run["cancelled"] == 0 and run["tests"] == run["pass"] for run in validation["runs"])
    outcome = "all recorded runs passed" if all_passed else "not all recorded runs passed"
    return f"Current Gate A validation uses `{current_reference}`: {len(validation['runs'])} recorded validation run(s), latest result {latest['pass']}/{latest['tests']} tests passed; {outcome}. Command: `{validation['command']}`."


def main():
    parser = argparse.ArgumentParser(description="Generate WEAVE release metadata")
    parser.add_argument("--version", default="1.0.0")
    args = parser.parse_args()
    version = args.version
    current_reference = f"releases/v{version}/evidence/gate-a-current.json"
    current = load_current(ROOT / current_reference, version)
    summary = validation_summary(current, current_reference)
    toolchain = current["toolchain"] if current else None
    candidate = current["candidate"] if current else None
    OUT = ROOT / f"releases/v{version}"
    OUT.mkdir(parents=True, exist_ok=True)
    capabilities = [path for edition in ["core", "forge", "enterprise"] for path in sorted((ROOT / edition).rglob("capability.json"))]
    paths = [ROOT / "registry.json", *sorted((ROOT / "catalogs").glob("*.json")), *capabilities, *sorted((ROOT / "schemas").glob("*.json"))]
    for path in capabilities:
        assert_manifest_contained(path)
    inputs = [{"path": str(path.relative_to(ROOT)), "sha256": hashlib.sha256(path.read_bytes()).hexdigest()} for path in paths]

    def edition_count(edition, kind):
        return sum(1 for path in capabilities if path.relative_to(ROOT).parts[0] == edition and json.loads(path.read_text())["kind"] == kind)

    def verified(host):
        return bool(capabilities) and all(
            any(item["host"] == host and item["status"] == "Verified" for item in json.loads(path.read_text())["compatibility"])
            for path in capabilities
        )

    kimi_verified = verified("kimi-code")
    claude_verified = verified("claude-code")

    manifest = {
        "schemaVersion": "weave.release/v1",
        "version": version,
        "status": "CANDIDATE_NOT_APPROVED",
        "capabilities": len(capabilities),
        "editions": {
            "CORE": f"{edition_count('core', 'skill')} Core skills and {edition_count('core', 'integration')} integrations",
            "FORGE": f"{edition_count('forge', 'skill')} skills and {edition_count('forge', 'workflow')} workflows",
            "ENTERPRISE": f"{edition_count('enterprise', 'skill')} skills, {edition_count('enterprise', 'integration')} integrations, and {edition_count('enterprise', 'workflow')} workflows",
        },
        "validation": {
            "testsPassed": None,
            "status": "SEE_CURRENT_GATE_A_EXECUTION_RECORD",
            "command": "npm --prefix packages/validator test",
            "executionRecord": current_reference,
            "hostExecution": kimi_verified,
            "hostExecutionScope": ("Claude Code and Kimi Code" if claude_verified else "Kimi Code") + " on macOS, synthetic scenarios, pre-release build" if kimi_verified else "No current-candidate host execution; Kimi Code/macOS qualification of all canonical capabilities pending",
            "liveProviders": False,
        },
        "sourceIdentity": {"status": "PENDING_EXTERNAL_BINDING", "record": current_reference},
        "toolchainRecord": current_reference,
        "compatibility": {"verifiedHosts": int(kimi_verified) + int(claude_verified), "status": "Partial" if kimi_verified else "Untested", "report": f"releases/v{version}/compatibility.md"},
        "inputs": inputs,
        "releaseBlockers": ["Private security-reporting destination verification", "Complete host execution evidence and approved support scope", "Maintainer public-release approval"],
    }
    manifest["phase8Qualification"] = {
        "status": "NO_GO", "frozenCommit": False, "releaseCommit": None, "ownershipApproved": True, "rootLicense": "MIT", "securityReportingVerified": False,
        "hostExecution": {"claude-code": "VERIFIED" if claude_verified else "UNTESTED", "codex": "UNTESTED", "kimi-code": "VERIFIED" if kimi_verified else "UNTESTED"},
        "cli": {"macos": "UNTESTED", "linux": "UNTESTED", "windows": "UNTESTED"}, "workflowRecovery": "MANUAL_ONLY", "maintainerApproval": False,
        "maintainerSignoffIntent": False, "evidencePackage": f"releases/v{version}/evidence", "signoff": f"releases/v{version}/signoff/approval-record.md",
    }
    manifest["gateA"] = {
        "status": "PREPARATION_PENDING",
        "distributionAuthorized": False,
        "approvalRecord": f"releases/v{version}/signoff/approval-record.md",
        "readinessChecklist": f"releases/v{version}/readiness.md",
    }
    # Only a recorded publication may claim approval; without it every version stays a candidate.
    published_file = OUT / "published.json"
    published = json.loads(published_file.read_text()) if published_file.is_file() else None
    if published:
        manifest["status"] = "APPROVED"
        manifest["releaseBlockers"] = []
        manifest["published"] = published
        del manifest["phase8Qualification"], manifest["gateA"]
        manifest["sourceIdentity"] = {"status": "TAGGED", "tag": f"v{version}"}
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    scope = f"All {len(capabilities)} canonical capabilities are Verified on Kimi Code 2.10.0/macOS (arm64) from two synthetic-scenario sessions each on a pre-release build. Claude Code, Codex, Linux, Windows, live providers, and production use remain Untested."
    claude_status = "Untested | Excluded; no recorded invocation"
    if claude_verified:
        claude_status = "Verified | Synthetic scenarios on macOS, one session per scenario"
        scope = f"All {len(capabilities)} canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 on macOS (arm64) with synthetic scenarios on a pre-release build. Codex, Linux, Windows, live providers, and production use remain Untested."
    compatibility_intro = f"Canonical compatibility remains Untested overall. No current-candidate actual-host execution has been recorded. Qualification is scoped to all {len(capabilities)} canonical capabilities on Kimi Code/macOS."
    kimi_status = "Untested | Scoped qualification pending; no current-candidate invocation"
    if kimi_verified:
        compatibility_intro = scope
        kimi_status = "Verified | Synthetic scenarios on macOS; records kept by the maintainer"
    (OUT / "compatibility.md").write_text(f"""# WEAVE v{version} compatibility report

{compatibility_intro}

| Host | Adapter | Recorded version | Status | Evidence boundary |
|---|---|---|---|---|
| claude-code | 0.1.0 | 2.1.308 | {claude_status} |
| codex | 0.1.1 | 0.177.3 | Untested | Excluded; no recorded invocation |
| kimi-code | 0.1.0 | 2.10.0 | {kimi_status} |

See `docs/compatibility/matrix.md`. Future host evidence must record scenarios, versions, timestamps, results, and limitations.
""")
    toolchain_text = "No current exact toolchain record." if toolchain is None else f"Node.js {toolchain['node']}, npm {toolchain['npm']}, Python {toolchain['python']}, TypeScript {toolchain['typescript']}."
    candidate_text = "No current candidate hash is bound." if candidate is None else f"Candidate SHA-256: `{candidate['sha256']}`; {candidate['files']} packaged files. Source identity: `{current['sourceIdentity']['status']}`. Integrity evidence is not artifact authenticity or proof of origin."
    compatibility_summary = f"No current-candidate actual-host execution has been recorded. Qualification covers all {len(capabilities)} canonical capabilities on Kimi Code/macOS; every other host and platform remains excluded."
    status_line = "Canonical compatibility remains **Untested** overall."
    host_limitation = "Private security reporting and real host execution remain incomplete."
    detection_limitation = "All host compatibility is Untested; detected CLIs do not prove skill execution."
    if kimi_verified:
        status_line = compatibility_summary = scope
        compatibility_summary = "Exact-final-candidate results are held in the external qualification package; no Kimi Code run on a final candidate has completed."
        host_limitation = "Private vulnerability reporting is configured but no reporter submission has been exercised; host execution covers Kimi Code on macOS only."
        detection_limitation = "Claude Code and Codex are Untested; detected CLIs do not prove skill execution."
        if claude_verified:
            host_limitation = "Private vulnerability reporting is configured but no reporter submission has been exercised; host execution covers macOS only."
            detection_limitation = "Codex is Untested; detected CLIs do not prove skill execution."
    recommendation = "NO-GO for public release until candidate qualification, public security reporting, operational controls, explicit human release approval, and separate distribution authorization are complete."
    security_gate = "establish and verify a public-appropriate private vulnerability-reporting destination and maintainer access"
    distribution_gate = "assign public-release support roles and exercise publication, withdrawal, replacement, and recipient-notification procedures"
    compatibility_gate = "qualify every canonical capability through actual Kimi Code on macOS and keep every other host and platform excluded"
    if claude_verified:
        compatibility_gate = "complete a Kimi Code run on the final candidate; keep Codex, Linux, and Windows excluded"
    elif kimi_verified:
        compatibility_gate = "confirm the final candidate on Kimi Code and keep every other host and platform excluded"
    (OUT / "release-notes.md").write_text(f"""# WEAVE v{version} candidate notes

This is a maintainer-review candidate. Neither controlled internal distribution nor public release is currently authorized by this record.

## Implemented scope

- {edition_count('core', 'skill')} Core skills and {edition_count('core', 'integration')} Core integrations with canonical schemas and validation.
- {edition_count('forge', 'skill')} Forge skills and {edition_count('forge', 'workflow')} synthetic workflows.
- {edition_count('enterprise', 'skill')} Enterprise skills, {edition_count('enterprise', 'integration')} integrations, and {edition_count('enterprise', 'workflow')} workflows spanning discovery through transition.
- Claude Code, Codex, and Kimi Code generation adapters; TypeScript CLI with dry-run, pinning, update, removal, and ownership protection.
- Deterministic registry/catalogues, documentation, CI validation, security/license checks, and community templates.

## Validation

{summary}

Historical execution records are retained separately and are not rewritten as current results. The static release manifest distinguishes {len(inputs)} source inputs from the packaged candidate file count and points to the current execution record instead of embedding an unverified test total.

Exact toolchain: {toolchain_text}

{candidate_text}

## Known limitations

- Public ownership and MIT licensing are approved. {host_limitation}
- {detection_limitation}
- Additional Forge/Enterprise proposals and other unimplemented future scope remain absent from this candidate.
- Production readiness is not claimed. Organization-specific operational suites and readiness checks are excluded.
- Synthetic ROI/TCO inputs are estimates, not customer outcomes.

## Recommendation

{recommendation}
""")
    (OUT / "readiness.md").write_text(f"""# WEAVE v{version} readiness assessment

## Decision: NO-GO for public release

Gate A preparation is not distribution approval. A maintainer-controlled local preview remains reasonable under the existing restrictions.

## Evidence available

The registry contains {len(capabilities)} capabilities. Synthetic workflows demonstrate success and failure gates without live provider writes. Adapter output and CLI ownership protections are tested. No external deployment or production customer outcome occurred.

{status_line} {compatibility_summary}

{summary}

## Blocking gates

1. **Source and approval:** freeze the reviewed source, bind the exact candidate, and obtain scoped human approval.
2. **Security reporting:** {security_gate}.
3. **Distribution and support:** {distribution_gate}.
4. **Compatibility:** {compatibility_gate}.

## Nonblocking but explicit backlog

Unbuilt generic proposals, additional host targets, and organization-specific operational suites are not implemented features of this candidate. They remain absent from release claims.

## Risk statement

Manifest validation and successful POCs do not prove host behavior, security, legal compliance, customer ROI, or production readiness. Do not remove these limitations without new evidence.
""")
    if published:
        (OUT / "release-notes.md").write_text(f"""# WEAVE v{version}

Released {published['date']}: [download]({published['url']})

- {edition_count('core', 'skill')} Core skills and {edition_count('core', 'integration')} integrations.
- {edition_count('forge', 'skill')} Forge skills and {edition_count('forge', 'workflow')} workflows.
- {edition_count('enterprise', 'skill')} Enterprise skills, {edition_count('enterprise', 'integration')} integrations and {edition_count('enterprise', 'workflow')} workflows.
- Adapters for Claude Code, Kimi Code and Codex, and a command-line installer with preview, update and uninstall.

See [compatibility](compatibility.md).
""")
        (OUT / "compatibility.md").write_text(f"""# WEAVE v{version} compatibility

| Host | Version | Status |
|---|---|---|
| Claude Code | 2.1.308 | {"Verified" if claude_verified else "Untested"} |
| Kimi Code | 2.10.0 | {"Verified" if kimi_verified else "Untested"} |
| Codex | 0.177.3 | Untested |

Tested on macOS (Apple silicon) with synthetic scenarios. Linux, Windows and live providers are untested.
""")
        (OUT / "readiness.md").unlink(missing_ok=True)
        del manifest["validation"]["executionRecord"], manifest["toolchainRecord"], manifest["sourceIdentity"]["tag"]
        manifest["sourceIdentity"] = {"status": "TAGGED", "tag": f"v{version}"}
        manifest["validation"] = {"command": manifest["validation"]["command"], "hostExecution": manifest["validation"]["hostExecution"], "liveProviders": False}
        (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(json.dumps({"release": version, "inputs": len(inputs), "status": manifest["status"], "currentExecutionRecord": current is not None}))


if __name__ == "__main__":
    raise SystemExit(main())
