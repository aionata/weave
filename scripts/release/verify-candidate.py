#!/usr/bin/env python3
import argparse
import hashlib
import json
import stat
import unicodedata
import zipfile
from pathlib import Path, PurePosixPath, PureWindowsPath


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def safe_name(name):
    return isinstance(name, str) and bool(name) and not name.startswith(("/", "\\")) and "\\" not in name and ".." not in PurePosixPath(name).parts and not PurePosixPath(name).drive and not PureWindowsPath(name).drive


def normalized_path(name):
    return PurePosixPath(unicodedata.normalize("NFC", name).casefold()).as_posix()


def validate_paths(names, file_names, label):
    normalized = {}
    for name in names:
        if not safe_name(name):
            raise ValueError(f"Unsafe archive path: {name}")
        key = normalized_path(name)
        if key in normalized:
            raise ValueError(f"{label} contains a normalized path collision: {normalized[key]} and {name}")
        normalized[key] = name
    files = {normalized_path(name) for name in file_names}
    for name in files:
        parts = PurePosixPath(name).parts
        for length in range(1, len(parts)):
            parent = PurePosixPath(*parts[:length]).as_posix()
            if parent in files:
                raise ValueError(f"{label} contains a file/directory path conflict: {parent} is also a parent directory")


def validate_metadata(metadata):
    if not isinstance(metadata, dict):
        raise ValueError("Candidate metadata must be an object")
    fields = {
        "schemaVersion": str,
        "version": str,
        "status": str,
        "capabilities": int,
        "industryPacks": int,
        "toolchain": dict,
        "releaseManifestSha256": str,
        "files": list,
    }
    for name, kind in fields.items():
        if name not in metadata or not isinstance(metadata[name], kind) or (kind is int and isinstance(metadata[name], bool)):
            raise ValueError(f"Candidate metadata has a missing or invalid field: {name}")
    if metadata["schemaVersion"] != "weave.internal-candidate/v1" or metadata["status"] != "INTERNAL_CANDIDATE_NOT_APPROVED":
        raise ValueError("Candidate identity or approval metadata is invalid")
    if metadata["capabilities"] < 0 or metadata["industryPacks"] < 0:
        raise ValueError("Candidate metadata inventory counts cannot be negative")
    for item in metadata["files"]:
        if not isinstance(item, dict) or not isinstance(item.get("path"), str) or not isinstance(item.get("sha256"), str):
            raise ValueError("Candidate metadata contains an invalid file entry")
        if len(item["sha256"]) != 64 or any(character not in "0123456789abcdef" for character in item["sha256"]):
            raise ValueError(f"Candidate metadata contains an invalid file hash: {item['path']}")


def validate_release(archive, metadata):
    release_bytes = archive.read(f"releases/v{metadata['version']}/manifest.json")
    release = json.loads(release_bytes)
    if release.get("schemaVersion") != "weave.release/v1" or release.get("version") != metadata["version"]:
        raise ValueError("Candidate version does not match the packaged release manifest")
    if hashlib.sha256(release_bytes).hexdigest() != metadata["releaseManifestSha256"]:
        raise ValueError("Candidate release-manifest hash is inconsistent")
    for name, label in [("packages/cli/package.json", "CLI"), ("packages/validator/package.json", "Validator")]:
        package = json.loads(archive.read(name))
        if package.get("version") != metadata["version"]:
            raise ValueError(f"{label} package version does not match the candidate")
    registry = json.loads(archive.read("registry.json"))
    if registry.get("schemaVersion") != "weave.registry/v1" or not isinstance(registry.get("capabilities"), list):
        raise ValueError("Packaged canonical registry is malformed")
    catalog = json.loads(archive.read("catalogs/industry-packs.json"))
    if catalog.get("schemaVersion") != "weave.catalog/v1" or not isinstance(catalog.get("packs"), list):
        raise ValueError("Packaged industry-pack catalog is malformed")
    capabilities = len(registry["capabilities"])
    packs = len(catalog["packs"])
    if metadata["capabilities"] != capabilities or release.get("capabilities") != capabilities:
        raise ValueError(f"Candidate capability count does not match the canonical registry: {capabilities}")
    if metadata["industryPacks"] != packs or release.get("industryPacks") != packs:
        raise ValueError(f"Candidate industry-pack count does not match the canonical catalog: {packs}")


def main():
    parser = argparse.ArgumentParser(description="Verify and optionally extract an internal WEAVE candidate")
    parser.add_argument("package")
    parser.add_argument("--checksum")
    parser.add_argument("--extract")
    args = parser.parse_args()
    package = Path(args.package)
    checksum = Path(args.checksum) if args.checksum else Path(str(package) + ".sha256")
    expected_parts = checksum.read_text().split()
    if len(expected_parts) != 2 or expected_parts[1] != package.name:
        raise ValueError("Checksum filename does not match the package")
    actual_hash = digest(package)
    if actual_hash != expected_parts[0]:
        raise ValueError(f"Package hash/integrity check failed: {actual_hash} != {expected_parts[0]}")
    with zipfile.ZipFile(package) as archive:
        entries = archive.infolist()
        names = [entry.filename for entry in entries]
        if len(names) != len(set(names)):
            raise ValueError("Archive contains duplicate paths")
        for entry in entries:
            mode = entry.external_attr >> 16
            if stat.S_ISLNK(mode) or (stat.S_IFMT(mode) not in {0, stat.S_IFREG, stat.S_IFDIR}):
                raise ValueError(f"Archive contains a non-regular or symlinked entry: {entry.filename}")
        validate_paths(names, [entry.filename for entry in entries if not entry.is_dir()], "Archive")
        if "weave-candidate.json" not in names:
            raise ValueError("Candidate metadata is missing")
        metadata = json.loads(archive.read("weave-candidate.json"))
        validate_metadata(metadata)
        listed = metadata["files"]
        listed_names = [item["path"] for item in listed]
        if len(listed_names) != len(set(listed_names)):
            raise ValueError("Candidate metadata contains duplicate paths")
        validate_paths(listed_names, listed_names, "Candidate metadata")
        archive_names = set(names) - {"weave-candidate.json"}
        if {normalized_path(name) for name in listed_names} != {normalized_path(name) for name in archive_names}:
            raise ValueError("Archive contents differ from candidate metadata")
        if set(listed_names) != archive_names:
            raise ValueError("Archive and candidate metadata path representations collide after normalization")
        for item in listed:
            if hashlib.sha256(archive.read(item["path"])).hexdigest() != item["sha256"]:
                raise ValueError(f"Candidate file integrity check failed: {item['path']}")
        validate_release(archive, metadata)
        extracted = None
        if args.extract:
            destination = Path(args.extract)
            if destination.is_symlink():
                raise ValueError("Extraction destination is a symlink")
            if destination.exists() and any(destination.iterdir()):
                raise ValueError("Extraction destination is not empty")
            destination.mkdir(parents=True, exist_ok=True)
            canonical_destination = destination.resolve()
            for entry in entries:
                if entry.is_dir():
                    continue
                path = canonical_destination / entry.filename
                if not path.resolve().is_relative_to(canonical_destination):
                    raise ValueError(f"Extraction escapes destination: {entry.filename}")
                path.parent.mkdir(parents=True, exist_ok=True)
                with path.open("xb") as output:
                    output.write(archive.read(entry))
            extracted = str(destination)
    print(json.dumps({"version": metadata["version"], "capabilities": metadata["capabilities"], "files": len(listed), "integrityVerified": True, "extractedTo": extracted, "status": metadata["status"]}))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(str(error), file=__import__("sys").stderr)
        raise SystemExit(1)
