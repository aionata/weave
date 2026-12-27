import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

const root = resolve(import.meta.dirname, "../../../../..");
const packager = resolve(root, "scripts/release/package-candidate.py");
const verifier = resolve(root, "scripts/release/verify-candidate.py");
const capabilityCount = JSON.parse(readFileSync(resolve(root, "registry.json"), "utf8")).capabilities.length;
const candidateVersion = JSON.parse(readFileSync(resolve(root, "packages/validator/package.json"), "utf8")).version;

function fixture(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-internal-release-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

function run(command: string, args: string[], cwd = root) {
    return spawnSync(command, args, { encoding: "utf8", cwd });
}

function build(source: string, out: string) {
    const isolation = source === root ? mkdtempSync(join(tmpdir(), "weave-package-source-")) : null;
    const packagingRoot = isolation ? join(isolation, "source") : source;
    if (isolation) {
        cpSync(root, packagingRoot, {
            recursive: true,
            filter: sourcePath => sourcePath !== join(root, "packages/validator/dist") && ![".git", ".env"].includes(sourcePath.split("/").at(-1) ?? ""),
        });
    }
    try {
        const result = run("python3", [packager, "--root", packagingRoot, "--out", out]);
        assert.equal(result.status, 0, result.stderr);
        return result;
    } finally {
        if (isolation) rmSync(isolation, { recursive: true, force: true });
    }
}

function verify(packagePath: string, extra: string[] = [], cwd = root) {
    return run("python3", [verifier, packagePath, ...extra], cwd);
}

function npm(directory: string) {
    const result = run("npm", ["--prefix", join(directory, "packages/validator"), "ci", "--ignore-scripts"], directory);
    assert.equal(result.status, 0, result.stderr);
}

function cli(directory: string): string {
    return join(directory, "packages/validator/dist/packages/cli/src/cli.js");
}

function install(directory: string, target: string, capability: string) {
    const result = run(process.execPath, [cli(directory), "install", "--host", "kimi-code", "--target", target, "--id", capability, "--yes"], directory);
    assert.equal(result.status, 0, result.stderr);
}

function compile(directory: string) {
    const result = run("npm", ["--prefix", join(directory, "packages/validator"), "run", "build"], directory);
    assert.equal(result.status, 0, result.stderr);
}

function archiveText(packagePath: string, name: string): string {
    const result = run("python3", ["-c", "import sys,zipfile; sys.stdout.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]).decode())", packagePath, name]);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
}

function archiveNames(packagePath: string): string[] {
    const result = run("python3", ["-c", "import json,sys,zipfile; print(json.dumps(zipfile.ZipFile(sys.argv[1]).namelist()))", packagePath]);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout) as string[];
}

type PackageMutation = {
    add?: Record<string, string>;
    metadata?: Record<string, unknown>;
    removeMetadata?: string[];
    fileVersions?: Record<string, string>;
    metadataPaths?: Record<string, string>;
    rawMetadata?: string;
    archiveAliases?: { archive: string; metadata: string; content: string }[];
};

function mutatePackage(source: string, destination: string, mutation: PackageMutation) {
    const script = `
import hashlib, json, sys, zipfile
from pathlib import Path
source, destination, mutation = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
with zipfile.ZipFile(source) as archive:
    entries = [(entry, archive.read(entry)) for entry in archive.infolist()]
    metadata = json.loads(archive.read("weave-candidate.json"))
for path, version in mutation.get("fileVersions", {}).items():
    def change(entry, content):
        if entry.filename != path:
            return entry, content
        value = json.loads(content)
        value["version"] = version
        content = (json.dumps(value, indent=2) + "\\n").encode()
        for item in metadata["files"]:
            if item["path"] == path:
                item["sha256"] = hashlib.sha256(content).hexdigest()
        return entry, content
    entries = [change(entry, content) for entry, content in entries]
for path, content in mutation.get("add", {}).items():
    content = content.encode()
    entries.append((zipfile.ZipInfo(path), content))
    metadata["files"].append({"path": path, "sha256": hashlib.sha256(content).hexdigest()})
for item in mutation.get("archiveAliases", []):
    content = item["content"].encode()
    entries.append((zipfile.ZipInfo(item["archive"]), content))
    metadata["files"].append({"path": item["metadata"], "sha256": hashlib.sha256(content).hexdigest()})
metadata.update(mutation.get("metadata", {}))
for name in mutation.get("removeMetadata", []):
    metadata.pop(name, None)
for old, new in mutation.get("metadataPaths", {}).items():
    for item in metadata["files"]:
        if item["path"] == old:
            item["path"] = new
serialized = mutation.get("rawMetadata", json.dumps(metadata, indent=2) + "\\n").encode()
entries = [(entry, serialized) if entry.filename == "weave-candidate.json" else (entry, content) for entry, content in entries]
with zipfile.ZipFile(destination, "w") as archive:
    for entry, content in entries:
        archive.writestr(entry, content)
Path(destination + ".sha256").write_text(hashlib.sha256(Path(destination).read_bytes()).hexdigest() + "  " + Path(destination).name + "\\n")
`;
    const result = run("python3", ["-c", script, source, destination, JSON.stringify(mutation)]);
    assert.equal(result.status, 0, result.stderr);
}

test("internal candidate packages are deterministic, inspectable, and reject tampering or unsafe paths", t => {
    const directory = fixture(t);
    const one = join(directory, "one.zip");
    const two = join(directory, "two.zip");
    build(root, one);
    build(root, two);
    assert.equal(createHash("sha256").update(readFileSync(one)).digest("hex"), createHash("sha256").update(readFileSync(two)).digest("hex"));
    for (const packagePath of [one, two]) {
        const result = verify(packagePath);
        assert.equal(result.status, 0, result.stderr);
        const report = JSON.parse(result.stdout);
        assert.equal(report.version, candidateVersion);
        assert.equal(report.capabilities, capabilityCount);
        assert.equal(report.integrityVerified, true);
        assert.ok(report.files > 500);
    }
    const files = archiveNames(one);
    assert.ok(files.includes("weave-candidate.json"));
    assert.ok(files.includes("enterprise/workflows/api-to-reusable-connector/scripts/run-workflow.py"));
    assert.ok(files.includes("enterprise/integrations/rest-connector/connector.py"));
    assert.ok(files.includes("enterprise/integrations/graphql-connector/connector.py"));
    assert.equal(files.some(name => name.includes("node_modules") || name.includes("__pycache__") || name.endsWith(".pyc") || name.endsWith(".DS_Store") || name.startsWith("tests/")), false);
    assert.equal(files.some(name => name.startsWith("/") || name.split("/").includes("..") || name.includes("\\")), false);

    const tampered = join(directory, "tampered.zip");
    cpSync(one, tampered);
    writeFileSync(join(directory, "tampered.zip"), readFileSync(one));
    const tamper = run("python3", ["-c", "import sys; p=sys.argv[1]; data=open(p,'rb').read(); open(p,'wb').write(data+b'x')", tampered]);
    assert.equal(tamper.status, 0, tamper.stderr);
    const rejected = verify(tampered, ["--checksum", `${one}.sha256`]);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /hash|integrity|checksum/i);

    const unsafe = join(directory, "unsafe.zip");
    const create = run("python3", ["-c", "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1],'w'); z.writestr('../outside.txt','unsafe'); z.close()", unsafe]);
    assert.equal(create.status, 0, create.stderr);
    const unsafeResult = verify(unsafe, ["--extract", join(directory, "must-not-extract")]);
    assert.equal(unsafeResult.status, 1);
    assert.equal(existsSync(join(directory, "outside.txt")), false);
    assert.equal(existsSync(join(directory, "must-not-extract")), false);
});

test("candidate packaging follows the declared package version", t => {
    const directory = fixture(t);
    const sourceCopy = join(directory, "source");
    cpSync(root, sourceCopy, { recursive: true, filter: source => ![".git", ".env", "node_modules"].includes(source.split("/").at(-1) ?? "") });
    for (const path of ["packages/cli/package.json", "packages/validator/package.json", "packages/validator/package-lock.json"]) {
        const packagePath = join(sourceCopy, path);
        const value = JSON.parse(readFileSync(packagePath, "utf8"));
        value.version = "0.1.1";
        if (value.packages?.[""]) value.packages[""].version = "0.1.1";
        writeFileSync(packagePath, JSON.stringify(value, null, 2) + "\n");
    }
    const releaseDirectory = join(sourceCopy, "releases/v0.1.1");
    mkdirSync(releaseDirectory, { recursive: true });
    const release = JSON.parse(readFileSync(join(sourceCopy, "releases/v0.1.0/manifest.json"), "utf8"));
    release.version = "0.1.1";
    writeFileSync(join(releaseDirectory, "manifest.json"), JSON.stringify(release, null, 2) + "\n");
    npm(sourceCopy);
    const packagePath = join(directory, "scoped.zip");
    build(sourceCopy, packagePath);
    const result = verify(packagePath);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).version, "0.1.1");
    const names = archiveNames(packagePath);
    assert.ok(names.includes("releases/v0.1.1/manifest.json"));
    assert.equal(names.includes("releases/v0.1.0/manifest.json"), false);
});

test("packaging rebuilds modified TypeScript and stops on build failure without overwriting artifacts", t => {
    const directory = fixture(t);
    const sourceCopy = join(directory, "source");
    cpSync(root, sourceCopy, { recursive: true, filter: source => ![".git", ".env", "node_modules"].includes(source.split("/").at(-1) ?? "") });
    npm(sourceCopy);
    compile(sourceCopy);
    const cliSource = join(sourceCopy, "packages/cli/src/cli.ts");
    writeFileSync(cliSource, readFileSync(cliSource, "utf8").replace("Usage: weave <command>", "Usage: STALE_BUILD_REGRESSION weave <command>"));
    const packagePath = join(directory, "fresh.zip");
    build(sourceCopy, packagePath);
    assert.match(archiveText(packagePath, "packages/cli/src/cli.ts"), /STALE_BUILD_REGRESSION/);
    assert.match(archiveText(packagePath, "packages/validator/dist/packages/cli/src/cli.js"), /STALE_BUILD_REGRESSION/);
    assert.equal(verify(packagePath).status, 0);

    const before = createHash("sha256").update(readFileSync(packagePath)).digest("hex");
    const checksumBefore = readFileSync(`${packagePath}.sha256`, "utf8");
    const overwrite = run("python3", [packager, "--root", sourceCopy, "--out", packagePath]);
    assert.equal(overwrite.status, 1);
    assert.equal(createHash("sha256").update(readFileSync(packagePath)).digest("hex"), before);
    assert.equal(readFileSync(`${packagePath}.sha256`, "utf8"), checksumBefore);

    writeFileSync(cliSource, "this is not valid TypeScript\n");
    const failedOutput = join(directory, "failed.zip");
    const failed = run("python3", [packager, "--root", sourceCopy, "--out", failedOutput]);
    assert.notEqual(failed.status, 0);
    assert.equal(existsSync(failedOutput), false);
    assert.equal(existsSync(`${failedOutput}.sha256`), false);
});

test("packaging excludes deleted and renamed TypeScript outputs", async t => {
    const directory = fixture(t);
    const sourceCopy = join(directory, "source");
    cpSync(root, sourceCopy, { recursive: true, filter: source => ![".git", ".env", "node_modules"].includes(source.split("/").at(-1) ?? "") });
    npm(sourceCopy);

    await t.test("deleted source leaves no compiled orphan", () => {
        const source = join(sourceCopy, "packages/registry/src/orphan-stale.ts");
        const runtime = join(sourceCopy, "packages/validator/dist/packages/registry/src/orphan-stale.js");
        writeFileSync(source, "export const orphanMarker = \"ORPHAN_RUNTIME_REGRESSION\";\n");
        compile(sourceCopy);
        assert.equal(existsSync(runtime), true);
        rmSync(source);
        const packagePath = join(directory, "without-orphan.zip");
        build(sourceCopy, packagePath);
        assert.equal(archiveNames(packagePath).includes("packages/validator/dist/packages/registry/src/orphan-stale.js"), false);
        assert.equal(verify(packagePath).status, 0);
    });

    await t.test("renamed source packages only the new runtime", () => {
        const oldSource = join(sourceCopy, "packages/registry/src/rename-before.ts");
        const newSource = join(sourceCopy, "packages/registry/src/rename-after.ts");
        const oldRuntime = "packages/validator/dist/packages/registry/src/rename-before.js";
        const newRuntime = "packages/validator/dist/packages/registry/src/rename-after.js";
        writeFileSync(oldSource, "export const renamedMarker = \"RENAMED_RUNTIME_REGRESSION\";\n");
        compile(sourceCopy);
        assert.equal(existsSync(join(sourceCopy, oldRuntime)), true);
        renameSync(oldSource, newSource);
        const packagePath = join(directory, "renamed.zip");
        build(sourceCopy, packagePath);
        const names = archiveNames(packagePath);
        assert.equal(names.includes(oldRuntime), false);
        assert.equal(names.includes(newRuntime), true);
        assert.match(archiveText(packagePath, newRuntime), /RENAMED_RUNTIME_REGRESSION/);
        assert.equal(verify(packagePath).status, 0);
    });
});

test("archive preflight rejects Unicode collisions and file-directory conflicts without partial output", async t => {
    const directory = fixture(t);
    const valid = join(directory, "valid.zip");
    build(root, valid);
    const cases: { name: string; mutation: PackageMutation; diagnostic: RegExp }[] = [
        {
            name: "Unicode normalization collision",
            mutation: { add: { "unicode/é.txt": "first", "unicode/e\u0301.txt": "second" } },
            diagnostic: /collision|normalize/i,
        },
        {
            name: "equivalent metadata collision",
            mutation: { metadataPaths: { "README.md": "unicode/é.txt", "LICENSE": "unicode/e\u0301.txt" } },
            diagnostic: /collision|normalize/i,
        },
        {
            name: "file and child path conflict",
            mutation: { add: { "conflict": "file", "conflict/child.txt": "child" } },
            diagnostic: /conflict|parent|directory/i,
        },
    ];
    for (const item of cases) {
        await t.test(item.name, () => {
            const packagePath = join(directory, `${item.name.replaceAll(" ", "-")}.zip`);
            mutatePackage(valid, packagePath, item.mutation);
            const output = join(directory, `${item.name.replaceAll(" ", "-")}-out`);
            const result = verify(packagePath, ["--extract", output]);
            assert.equal(result.status, 1);
            assert.equal(existsSync(output), false, "preflight failure must not create a destination or partial files");
            assert.match(result.stderr, item.diagnostic);
        });
    }
});

test("archive preflight rejects case-insensitive collisions without partial extraction", async t => {
    const directory = fixture(t);
    const valid = join(directory, "valid.zip");
    build(root, valid);
    const cases: { name: string; mutation: PackageMutation }[] = [
        { name: "case-only archive collision", mutation: { add: { "case/Case.txt": "first", "case/case.txt": "second" } } },
        { name: "case-only metadata collision", mutation: { metadataPaths: { "README.md": "case/Case.txt", "LICENSE": "case/case.txt" } } },
        { name: "archive and metadata case disagreement", mutation: { archiveAliases: [{ archive: "case/Case.txt", metadata: "case/case.txt", content: "alias" }] } },
        { name: "combined case and Unicode collision", mutation: { add: { "mixed/É.txt": "first", "mixed/e\u0301.txt": "second" } } },
        { name: "case-insensitive parent-child conflict", mutation: { add: { "Parent": "file", "parent/child.txt": "child" } } },
    ];
    for (const [index, item] of cases.entries()) {
        await t.test(item.name, () => {
            const packagePath = join(directory, `case-${index}.zip`);
            mutatePackage(valid, packagePath, item.mutation);
            const output = join(directory, `case-${index}-out`);
            const result = verify(packagePath, ["--extract", output]);
            assert.equal(result.status, 1);
            assert.match(result.stderr, /collision|collide|normalize|conflict/i);
            assert.equal(existsSync(output), false);
        });
    }

    const packagePath = join(directory, "case-existing.zip");
    mutatePackage(valid, packagePath, { add: { "case/Case.txt": "first", "case/case.txt": "second" } });
    const output = join(directory, "case-existing-output");
    mkdirSync(output);
    writeFileSync(join(output, "preserve.txt"), "unchanged\n");
    const result = verify(packagePath, ["--extract", output]);
    assert.equal(result.status, 1);
    assert.deepEqual(readdirSync(output), ["preserve.txt"]);
    assert.equal(readFileSync(join(output, "preserve.txt"), "utf8"), "unchanged\n");
});

test("archive preflight rejects Windows drive and UNC paths without touching destinations", async t => {
    const directory = fixture(t);
    const valid = join(directory, "valid.zip");
    build(root, valid);
    for (const [index, name] of ["C:/escape.txt", "c:/escape.txt", "C:escape.txt", "//server/share/escape.txt", "C:\\escape.txt"].entries()) {
        await t.test(name, () => {
            const packagePath = join(directory, `drive-${index}.zip`);
            mutatePackage(valid, packagePath, { add: { [name]: "drive" } });
            const output = join(directory, `drive-${index}-out`);
            const result = verify(packagePath, ["--extract", output]);
            assert.equal(result.status, 1);
            assert.match(result.stderr, /unsafe|drive|path/i);
            assert.equal(existsSync(output), false);
        });
    }
    const packagePath = join(directory, "drive-existing.zip");
    mutatePackage(valid, packagePath, { add: { "D:/escape.txt": "drive" } });
    const output = join(directory, "existing-output");
    mkdirSync(output);
    writeFileSync(join(output, "preserve.txt"), "unchanged\n");
    const result = verify(packagePath, ["--extract", output]);
    assert.equal(result.status, 1);
    assert.equal(readFileSync(join(output, "preserve.txt"), "utf8"), "unchanged\n");
});

test("candidate metadata is checked against packaged runtime and canonical inventories", async t => {
    const directory = fixture(t);
    const valid = join(directory, "valid.zip");
    build(root, valid);
    const cases: { name: string; mutation: PackageMutation; diagnostic: RegExp }[] = [
        { name: "candidate version mismatch", mutation: { metadata: { version: "9.9.9" } }, diagnostic: /version|release/i },
        { name: "CLI version mismatch", mutation: { fileVersions: { "packages/cli/package.json": "9.9.9" } }, diagnostic: /CLI|version/i },
        { name: "validator version mismatch", mutation: { fileVersions: { "packages/validator/package.json": "9.9.9" } }, diagnostic: /validator|version/i },
        { name: "incorrect capability count", mutation: { metadata: { capabilities: 999 } }, diagnostic: /capabilit/i },
        { name: "incorrect industry-pack count", mutation: { metadata: { industryPacks: 999 } }, diagnostic: /industry|pack/i },
        { name: "negative counts", mutation: { metadata: { capabilities: -1, industryPacks: -1 } }, diagnostic: /metadata|count|negative/i },
        { name: "malformed metadata", mutation: { rawMetadata: "{" }, diagnostic: /JSON|metadata|Expecting/i },
        { name: "missing required metadata", mutation: { removeMetadata: ["version"] }, diagnostic: /metadata|version/i },
    ];
    for (const item of cases) {
        await t.test(item.name, () => {
            const packagePath = join(directory, `${item.name.replaceAll(" ", "-")}.zip`);
            mutatePackage(valid, packagePath, item.mutation);
            const output = join(directory, `${item.name.replaceAll(" ", "-")}-out`);
            const result = verify(packagePath, ["--extract", output]);
            assert.equal(result.status, 1);
            assert.match(result.stderr, item.diagnostic);
            assert.equal(existsSync(output), false);
        });
    }
    assert.equal(verify(valid).status, 0);
});

test("clean consumers validate identical packages and execute installed workflows after source removal", t => {
    const directory = fixture(t);
    const sourceCopy = join(directory, "source");
    cpSync(root, sourceCopy, { recursive: true, filter: source => ![".git", ".env"].includes(source.split("/").at(-1) ?? "") });
    const packagePath = join(directory, "weave-0.1.0.zip");
    build(sourceCopy, packagePath);
    renameSync(sourceCopy, join(directory, "source-unavailable"));
    try {
        const validations: unknown[] = [];
        for (const name of ["consumer-a", "consumer-b"]) {
            const consumer = join(directory, name);
            const result = verify(packagePath, ["--extract", consumer], directory);
            assert.equal(result.status, 0, result.stderr);
            npm(consumer);
            const validate = run(process.execPath, [cli(consumer), "validate"], consumer);
            assert.equal(validate.status, 0, validate.stderr);
            const report = JSON.parse(validate.stdout);
            assert.equal(report.capabilities, capabilityCount);
            assert.deepEqual(report.failures, []);
            validations.push(report);
        }
        assert.deepEqual(validations[0], validations[1]);
        const consumer = join(directory, "consumer-a");
        const target = join(directory, "installed");
        install(consumer, target, "weave.enterprise.problem-to-poc");
        const pocOutput = join(directory, "poc-output");
        const poc = run("python3", [join(target, "weave/workflows/problem-to-poc/scripts/run-workflow.py"), "--brief", join(target, "weave/workflows/problem-to-poc/examples/brief.md"), "--out", pocOutput], consumer);
        assert.equal(poc.status, 0, poc.stderr);
        assert.equal(JSON.parse(readFileSync(join(pocOutput, "validation.json"), "utf8")).status, "POC_COMPLETE_NOT_PRODUCTION_READY");
        const connectorTarget = join(directory, "connector-installed");
        install(consumer, connectorTarget, "weave.enterprise.api-to-reusable-connector");
        const connectorOutput = join(directory, "connector-output");
        const connector = run("python3", [join(connectorTarget, "weave/workflows/api-to-reusable-connector/scripts/run-workflow.py"), "--spec", join(consumer, "examples/enterprise/api-to-reusable-connector/api.json"), "--out", connectorOutput], consumer);
        assert.equal(connector.status, 0, connector.stderr);
        assert.equal(JSON.parse(readFileSync(join(connectorOutput, "validation.json"), "utf8")).status, "CONNECTOR_COMPLETE_NOT_PRODUCTION_VERIFIED");
        assert.ok(JSON.parse(readFileSync(join(connectorOutput, "06-contract-tests.json"), "utf8")).reports.every((item: { status: number }) => item.status === 0));
    } finally {
        renameSync(join(directory, "source-unavailable"), sourceCopy);
    }
});

test("consumer upgrades preserve selection, unowned files, and modified content on valid and failed updates", t => {
    const directory = fixture(t);
    const packagePath = join(directory, "candidate.zip");
    build(root, packagePath);
    const consumer = join(directory, "consumer");
    assert.equal(verify(packagePath, ["--extract", consumer]).status, 0);
    npm(consumer);
    const target = join(directory, "installed");
    install(consumer, target, "weave.design.find-usage");
    const manifestPath = join(consumer, "core/skills/design/find-usage/capability.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.version = "2.0.0";
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    const registryPath = join(consumer, "registry.json");
    const registry = JSON.parse(readFileSync(registryPath, "utf8"));
    registry.capabilities.find((item: { id: string }) => item.id === "weave.design.find-usage").version = "2.0.0";
    writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n");
    const unowned = join(target, "unowned.txt");
    writeFileSync(unowned, "preserve\n");
    const updated = run(process.execPath, [cli(consumer), "update", "--host", "kimi-code", "--target", target, "--id", "weave.design.find-usage", "--version", "2.0.0", "--yes"], consumer);
    assert.equal(updated.status, 0, updated.stderr);
    const lock = JSON.parse(readFileSync(join(target, ".weave/lock.json"), "utf8"));
    assert.equal(lock.capabilities["weave.design.find-usage"], "2.0.0");
    assert.equal(readFileSync(unowned, "utf8"), "preserve\n");
    const skill = join(target, ".kimi-code/skills/find-usage/SKILL.md");
    writeFileSync(skill, "user modification\n");
    const beforeFailed = readFileSync(join(target, ".weave/lock.json"), "utf8");
    const failed = run(process.execPath, [cli(consumer), "update", "--host", "kimi-code", "--target", target, "--yes"], consumer);
    assert.equal(failed.status, 1);
    assert.equal(readFileSync(skill, "utf8"), "user modification\n");
    assert.equal(readFileSync(join(target, ".weave/lock.json"), "utf8"), beforeFailed);
    renameSync(registryPath, join(consumer, "registry-missing.json"));
    const beforeMissing = readFileSync(join(target, ".weave/lock.json"), "utf8");
    const missing = run(process.execPath, [cli(consumer), "update", "--host", "kimi-code", "--target", target, "--yes"], consumer);
    assert.equal(missing.status, 1);
    assert.equal(readFileSync(join(target, ".weave/lock.json"), "utf8"), beforeMissing);
    assert.equal(readFileSync(skill, "utf8"), "user modification\n");
});
