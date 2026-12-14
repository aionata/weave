#!/usr/bin/env python3
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REQUIRED = ["glossary.md", "business-processes.md", "enterprise-systems.md", "integration-patterns.md", "reference-architectures.md", "kpis.md", "discovery-questions.md", "synthetic-demo.md", "regulatory-considerations.md"]


def validate(directory):
    errors = []
    manifest_path = directory / "pack.json"
    if not manifest_path.exists():
        return [f"Missing {manifest_path}"]
    try:
        manifest = json.loads(manifest_path.read_text())
    except Exception as error:
        return [f"Invalid manifest: {error}"]
    if manifest.get("kind") != "industry-pack" or manifest.get("schemaVersion") != "weave.industry-pack/v1":
        errors.append("Invalid pack identity")
    references = manifest.get("references", [])
    if set(references) != set(REQUIRED):
        errors.append("References must cover all nine knowledge areas exactly once")
    for reference in references + [manifest.get("evaluationDataset", "")]:
        path = directory / reference
        if not reference or reference.startswith("/") or ".." in Path(reference).parts or not path.is_file():
            errors.append(f"Missing or unsafe reference: {reference}")
    if manifest.get("implementationSkills") != []:
        errors.append("Industry packs must reference implementation capabilities, not duplicate them")
    regulatory = manifest.get("regulatory", {})
    if regulatory.get("complianceCertified") is not False or regulatory.get("legalAdvice") is not False:
        errors.append("Packs cannot claim certification or legal advice")
    if directory.name in ["financial-services", "healthcare"] and not (regulatory.get("jurisdictionReviewRequired") and regulatory.get("humanDecisionGateRequired")):
        errors.append("Jurisdiction review and human decision gates are mandatory")
    evaluation_path = directory / manifest.get("evaluationDataset", "")
    if evaluation_path.is_file():
        evaluation = json.loads(evaluation_path.read_text())
        if not evaluation.get("synthetic") or len(evaluation.get("cases", [])) < 2 or any("expected" not in case for case in evaluation["cases"]):
            errors.append("Evaluation data must have at least two synthetic cases with expected results")
    return errors


def main():
    parser = argparse.ArgumentParser(description="Validate WEAVE industry knowledge packs")
    parser.add_argument("--pack", action="append", default=[])
    parser.add_argument("--self-test-invalid", action="store_true")
    args = parser.parse_args()
    if args.self_test_invalid:
        import tempfile
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary) / "invalid"
            directory.mkdir()
            (directory / "pack.json").write_text(json.dumps({"kind": "industry-pack", "schemaVersion": "weave.industry-pack/v1", "references": ["missing.md"], "implementationSkills": [], "regulatory": {"complianceCertified": True, "legalAdvice": False}}))
            rejected = bool(validate(directory))
        print(json.dumps({"invalidPackRejected": rejected}))
        return 0 if rejected else 1
    ids = args.pack or sorted(path.name for path in (ROOT / "industry-packs").iterdir() if path.is_dir() and path.name != "scripts")
    errors = []
    for identifier in ids:
        errors.extend(f"{identifier}: {error}" for error in validate(ROOT / "industry-packs" / identifier))
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(json.dumps({"packsValidated": len(ids), "complianceCertified": False, "legalAdvice": False, "compatibility": "Untested"}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
