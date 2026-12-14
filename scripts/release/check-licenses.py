#!/usr/bin/env python3
import argparse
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


def main():
    parser = argparse.ArgumentParser(description="Check WEAVE distribution and ownership gates")
    parser.add_argument("--release", action="store_true")
    args = parser.parse_args()
    blockers = []
    if not (ROOT / "LICENSE").exists():
        blockers.append("Root LICENSE is absent; asset-level ownership review is incomplete")
    for edition in ["core", "forge", "enterprise"]:
        for path in (ROOT / edition).rglob("capability.json"):
            assert_manifest_contained(path)
            manifest = json.loads(path.read_text())
            if manifest.get("distribution", {}).get("public") and manifest.get("provenance", {}).get("redistribution") != "Safe to proceed":
                blockers.append(f"Public capability lacks redistribution approval: {path.relative_to(ROOT)}")
    for path in (ROOT / "industry-packs").glob("*/pack.json"):
        manifest = json.loads(path.read_text())
        if "ownership review required" in manifest.get("license", "").lower():
            blockers.append(f"Industry pack ownership review pending: {path.relative_to(ROOT)}")
    result = {"publicReleaseApproved": not blockers, "blockers": sorted(set(blockers)), "licenseScanType": "manifest-and-root-license-check", "legalReviewCompleted": False}
    print(json.dumps(result, indent=2))
    return 1 if args.release and blockers else 0


if __name__ == "__main__":
    raise SystemExit(main())
