#!/usr/bin/env python3
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CURRENT = ROOT / "releases/v0.1.0/evidence/gate-a-current.json"
CURRENT_REFERENCE = "releases/v0.1.0/evidence/gate-a-current.json"


def assert_manifest_contained(path):
    capability_root = path.parent.resolve()
    try:
        actual = path.resolve(strict=True)
    except OSError as error:
        raise ValueError(f"Capability manifest symlink is broken or cyclic: {path}") from error
    if not actual.is_relative_to(capability_root):
        raise ValueError(f"Capability manifest escapes its capability directory: {path}")


def load_current():
    if not CURRENT.exists():
        return None
    evidence = json.loads(CURRENT.read_text())
    if evidence.get("schemaVersion") != "weave.gate-a-current-evidence/v1":
        raise ValueError("Current Gate A evidence has an unsupported schema")
    source = evidence["sourceIdentity"]
    if not isinstance(source.get("status"), str) or source.get("gitCommit") is not None and not isinstance(source["gitCommit"], str):
        raise ValueError("Current Gate A source identity is malformed")
    candidate = evidence["candidate"]
    if candidate["version"] != "0.1.0" or not isinstance(candidate["files"], int) or candidate["files"] < 0:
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


def validation_summary(current):
    if current is None:
        return "No current Gate A execution record is available. Historical evidence remains separate and no current test count is inferred."
    validation = current["validation"]
    latest = validation["runs"][-1]
    all_passed = all(run["exit"] == 0 and run["fail"] == 0 and run["cancelled"] == 0 and run["tests"] == run["pass"] for run in validation["runs"])
    outcome = "all recorded runs passed" if all_passed else "not all recorded runs passed"
    return f"Current Gate A validation uses `{CURRENT_REFERENCE}`: {len(validation['runs'])} recorded validation run(s), latest result {latest['pass']}/{latest['tests']} tests passed; {outcome}. Command: `{validation['command']}`."


def main():
    current = load_current()
    summary = validation_summary(current)
    toolchain = current["toolchain"] if current else None
    candidate = current["candidate"] if current else None
    OUT = ROOT / "releases/v0.1.0"
    OUT.mkdir(parents=True, exist_ok=True)
    capabilities = [path for edition in ["core", "forge", "enterprise"] for path in sorted((ROOT / edition).rglob("capability.json"))]
    industry_packs = sorted((ROOT / "industry-packs").glob("*/pack.json"))
    paths = [ROOT / "registry.json", *sorted((ROOT / "catalogs").glob("*.json")), *capabilities, *industry_packs, *sorted((ROOT / "schemas").glob("*.json"))]
    for path in capabilities:
        assert_manifest_contained(path)
    inputs = [{"path": str(path.relative_to(ROOT)), "sha256": hashlib.sha256(path.read_bytes()).hexdigest()} for path in paths]

    def edition_count(edition, kind):
        return sum(1 for path in capabilities if path.relative_to(ROOT).parts[0] == edition and json.loads(path.read_text())["kind"] == kind)

    manifest = {
        "schemaVersion": "weave.release/v1",
        "version": "0.1.0",
        "status": "CANDIDATE_NOT_APPROVED",
        "capabilities": len(capabilities),
        "industryPacks": len(industry_packs),
        "editions": {
            "CORE": f"{edition_count('core', 'skill')} Core skills and {edition_count('core', 'integration')} integrations",
            "FORGE": f"{edition_count('forge', 'skill')} skills and {edition_count('forge', 'workflow')} workflows",
            "ENTERPRISE": f"{edition_count('enterprise', 'skill')} skills, {edition_count('enterprise', 'integration')} integrations, and {edition_count('enterprise', 'workflow')} workflows",
        },
        "validation": {
            "testsPassed": None,
            "status": "SEE_CURRENT_GATE_A_EXECUTION_RECORD",
            "command": "npm --prefix packages/validator test",
            "executionRecord": CURRENT_REFERENCE,
            "hostExecution": True,
            "hostExecutionScope": "Frozen-candidate Kimi Code find-usage only; all other hosts and scopes untested",
            "liveProviders": False,
        },
        "sourceIdentity": {"status": "PENDING_EXTERNAL_BINDING", "record": CURRENT_REFERENCE},
        "toolchainRecord": CURRENT_REFERENCE,
        "compatibility": {"verifiedHosts": 0, "status": "Untested", "report": "releases/v0.1.0/compatibility.md"},
        "demos": ["examples/forge/queueless", "examples/forge/product-idea-to-mvp", "enterprise/workflows/problem-to-poc/assets/poc-template", "examples/enterprise/solution-evaluation", "examples/enterprise/api-to-reusable-connector"],
        "inputs": inputs,
        "releaseBlockers": ["Private security-reporting destination verification", "Complete host execution evidence and approved support scope", "Maintainer public-release approval"],
    }
    manifest["phase8Qualification"] = {
        "status": "NO_GO", "frozenCommit": False, "releaseCommit": None, "ownershipApproved": True, "rootLicense": "MIT", "securityReportingVerified": False,
        "hostExecution": {"claude-code": "UNTESTED", "codex": "UNTESTED", "kimi-code": "FROZEN_CANDIDATE_FIND_USAGE_PASSED"},
        "cli": {"macos": "PASSED", "linux": "UNTESTED", "windows": "UNTESTED"}, "industryPacks": "6_SYNTHETIC_SCENARIOS_PASSED", "workflowRecovery": "MANUAL_ONLY", "maintainerApproval": False,
        "maintainerSignoffIntent": True, "evidencePackage": "releases/v0.1.0/evidence", "signoff": "releases/v0.1.0/signoff/approval-record.md",
    }
    manifest["gateA"] = {"status": "PREPARATION_PENDING", "distributionAuthorized": False, "approvalRecord": "releases/v0.1.0/gate-a/approval-record.md", "readinessChecklist": "releases/v0.1.0/gate-a/README.md"}
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    (OUT / "compatibility.md").write_text("""# WEAVE v0.1 compatibility report

Canonical compatibility remains Untested overall. Only Kimi Code 2.10.0 with `weave.design.find-usage` 1.0.0 has frozen-candidate execution evidence, limited to the synthetic macOS billing pilot.

| Host | Adapter | Recorded version | Status | Evidence boundary |
|---|---|---|---|---|
| claude-code | 0.1.0 | 2.1.308 | Untested | Excluded; no current frozen-candidate invocation |
| codex | 0.1.1 | 0.177.3 | Untested | Excluded; no current frozen-candidate invocation |
| kimi-code | 0.1.0 | 2.10.0 | Limited synthetic pilot only | Two actual find-usage invocations passed on macOS; all other scopes unverified |

See `docs/compatibility/matrix.md`. Future host evidence must record scenarios, versions, timestamps, results, and limitations.
""")
    toolchain_text = "No current exact toolchain record." if toolchain is None else f"Node.js {toolchain['node']}, npm {toolchain['npm']}, Python {toolchain['python']}, TypeScript {toolchain['typescript']}."
    candidate_text = "No current candidate hash is bound." if candidate is None else f"Candidate SHA-256: `{candidate['sha256']}`; {candidate['files']} packaged files. Source identity: `{current['sourceIdentity']['status']}`. Integrity evidence is not artifact authenticity or proof of origin."
    (OUT / "release-notes.md").write_text(f"""# WEAVE v0.1.0 candidate notes

This is a maintainer-review candidate. Neither controlled internal distribution nor public release is currently authorized by this record.

## Implemented scope

- {edition_count('core', 'skill')} Core skills and {edition_count('core', 'integration')} Core integrations with canonical schemas and validation.
- {edition_count('forge', 'skill')} Forge skills and {edition_count('forge', 'workflow')} synthetic workflows.
- {edition_count('enterprise', 'skill')} Enterprise skills, {edition_count('enterprise', 'integration')} integrations, and {edition_count('enterprise', 'workflow')} workflows spanning discovery through transition.
- {len(industry_packs)} industry knowledge packs with synthetic evaluation cases and regulatory review gates.
- Claude Code, Codex, and Kimi Code generation adapters; TypeScript CLI with dry-run, pinning, update, removal, and ownership protection.
- Deterministic registry/catalogues, documentation, CI validation, security/license checks, and community templates.

## Validation

{summary}

Historical execution records are retained separately and are not rewritten as current results. The static release manifest distinguishes {len(inputs)} source inputs from the packaged candidate file count and points to the current execution record instead of embedding an unverified test total.

Exact toolchain: {toolchain_text}

{candidate_text}

## Known limitations

- Public ownership and MIT licensing are approved. Private security reporting and real host execution remain incomplete.
- All host compatibility is Untested; detected CLIs do not prove skill execution.
- P1/P2 migration backlog and additional Forge/Enterprise proposals remain unimplemented.
- Production readiness is not claimed. Organization-specific operational suites and readiness checks are excluded.
- Synthetic ROI/TCO inputs are estimates, not customer outcomes.

## Recommendation

NO-GO for public release. Gate A distribution remains subject to `gate-a/README.md` and a signed scoped internal approval.
""")
    (OUT / "readiness.md").write_text(f"""# WEAVE v0.1 readiness assessment

## Decision: NO-GO for public release

Gate A preparation is not distribution approval. A maintainer-controlled local preview remains reasonable under the existing restrictions.

## Evidence available

The registry contains {len(capabilities)} capabilities and {len(industry_packs)} packs. Synthetic workflows demonstrate success and failure gates without live provider writes. Adapter output and CLI ownership protections are tested. No external deployment or production customer outcome occurred.

Canonical compatibility remains **Untested** overall. Current Kimi Code find-usage evidence qualifies only the synthetic macOS pilot and does not extend to other hosts, workflows, or platforms.

{summary}

## Blocking gates

1. **Source and approval:** freeze the reviewed source, bind the exact candidate, and obtain scoped human approval.
2. **Security reporting:** establish and verify the exact private internal reporting destination and role access.
3. **Distribution and support:** assign operational roles, control recipients, and exercise withdrawal and replacement procedures.
4. **Compatibility:** approve a limited host/platform statement based on the intended internal audience or obtain further evidence.

## Nonblocking but explicit backlog

Unbuilt generic proposals, additional host targets, and organization-specific operational suites are not v0.1 implemented features. They remain absent from release claims.

## Risk statement

Manifest validation and successful POCs do not prove host behavior, security, legal compliance, customer ROI, or production readiness. Do not remove these limitations without new evidence.
""")
    print(json.dumps({"release": "0.1.0", "inputs": len(inputs), "status": manifest["status"], "currentExecutionRecord": current is not None}))


if __name__ == "__main__":
    raise SystemExit(main())
