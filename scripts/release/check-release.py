#!/usr/bin/env python3
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description="Verify reproducible WEAVE release-candidate metadata")
    parser.add_argument("--version", default="0.1.0")
    args = parser.parse_args()
    directory = ROOT / "releases" / f"v{args.version}"
    manifest = json.loads((directory / "manifest.json").read_text())
    if manifest["version"] != args.version:
        raise ValueError("Requested version does not match release manifest")
    mismatches = [item["path"] for item in manifest["inputs"] if digest(ROOT / item["path"]) != item["sha256"]]
    registry = json.loads((ROOT / "registry.json").read_text())
    if len(registry["capabilities"]) != manifest["capabilities"]:
        raise ValueError("Registry capability count differs from release manifest")
    missing_demos = [path for path in manifest["demos"] if not (ROOT / path).exists()]
    if mismatches or missing_demos:
        raise ValueError(f"Release input mismatch: {mismatches}; missing demos: {missing_demos}")
    print(json.dumps({"version": args.version, "reproducible": True, "inputsVerified": len(manifest["inputs"]), "publicReleaseApproved": manifest["status"] == "APPROVED", "verifiedHosts": manifest["compatibility"]["verifiedHosts"]}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=__import__("sys").stderr)
        raise SystemExit(1)
