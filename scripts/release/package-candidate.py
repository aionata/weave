#!/usr/bin/env python3
import argparse
import hashlib
import json
import shutil
import subprocess
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
EXCLUDED_PARTS = {".git", "node_modules", "__pycache__"}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def source_files(root, version):
    selected = [
        "adapters", "core", "forge", "enterprise", "industry-packs", "examples", "schemas", "docs",
        "packages/cli", "packages/registry/src", "packages/validator/src", "packages/validator/dist/packages",
        "packages/validator/dist/adapters", "packages/validator/package.json", "packages/validator/package-lock.json", "scripts/evidence", f"releases/v{version}/manifest.json",
        "README.md", "SECURITY.md", "LICENSE", "THIRD_PARTY_NOTICES.md", "registry.json", "catalogs",
    ]
    files = []
    for selectedPath in selected:
        source = root / selectedPath
        if not source.exists():
            raise ValueError(f"Required package input is missing: {source}")
        candidates = [source] if source.is_file() else sorted(path for path in source.rglob("*") if path.is_file())
        for path in candidates:
            relative = path.relative_to(root)
            if any(part in EXCLUDED_PARTS for part in relative.parts) or path.suffix in {".pyc", ".pycache"} or path.name == ".DS_Store":
                continue
            if path.is_symlink():
                actual = path.resolve(strict=True)
                if not actual.is_relative_to(root):
                    raise ValueError(f"Package symlink escapes source root: {path}")
                if not actual.is_file():
                    raise ValueError(f"Package symlink is not a regular file: {path}")
            files.append(path)
    unique = {path.relative_to(root).as_posix(): path for path in files}
    return [unique[path] for path in sorted(unique)]


def main():
    parser = argparse.ArgumentParser(description="Create a deterministic internal WEAVE candidate without publishing it")
    parser.add_argument("--root", default=str(ROOT))
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    root = Path(args.root).resolve()
    version = json.loads((root / "packages/validator/package.json").read_text())["version"]
    release_path = root / f"releases/v{version}/manifest.json"
    output = Path(args.out)
    checksum = Path(str(output) + ".sha256")
    if output.exists() or checksum.exists():
        raise ValueError("Refusing to overwrite an existing package or checksum")
    for relative in ("packages/validator/dist/packages", "packages/validator/dist/adapters"):
        generated = root / relative
        if generated.is_symlink():
            raise ValueError(f"Generated runtime path is a symlink: {generated}")
        if generated.exists():
            shutil.rmtree(generated)
    build = subprocess.run(["npm", "--prefix", str(root / "packages/validator"), "run", "build"], cwd=root, capture_output=True, text=True)
    if build.returncode != 0:
        detail = build.stderr.strip() or build.stdout.strip()
        raise ValueError(f"Strict TypeScript build failed; candidate was not created:\n{detail}")
    files = source_files(root, version)
    registry = json.loads((root / "registry.json").read_text())
    release = json.loads(release_path.read_text())
    if registry["schemaVersion"] != "weave.registry/v1" or release["version"] != version:
        raise ValueError("Registry or release version metadata is inconsistent")
    metadata = {
        "schemaVersion": "weave.internal-candidate/v1",
        "version": release["version"],
        "status": "INTERNAL_CANDIDATE_NOT_APPROVED",
        "capabilities": len(registry["capabilities"]),
        "industryPacks": len(list((root / "industry-packs").glob("*/pack.json"))),
        "toolchain": {"node": ">=20.19.0", "python": "3 required for workflow runners"},
        "releaseManifestSha256": digest(release_path),
        "files": [{"path": path.relative_to(root).as_posix(), "sha256": digest(path)} for path in files],
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("xb") as stream:
        with zipfile.ZipFile(stream, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for path in [*files, ]:
                name = path.relative_to(root).as_posix()
                info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o100644 << 16
                archive.writestr(info, path.read_bytes())
            info = zipfile.ZipInfo("weave-candidate.json", date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, json.dumps(metadata, indent=2) + "\n")
    package_hash = digest(output)
    with checksum.open("x") as report:
        report.write(f"{package_hash}  {output.name}\n")
    print(json.dumps({"version": release["version"], "capabilities": metadata["capabilities"], "files": len(files), "package": str(output), "sha256": package_hash, "status": metadata["status"]}))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(str(error), file=__import__("sys").stderr)
        raise SystemExit(1)
