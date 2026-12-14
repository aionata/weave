import Ajv2020 from "ajv/dist/2020.js";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, parse as parsePath, relative, resolve } from "node:path";
import { parse } from "yaml";
import { Range, satisfies as semverSatisfies } from "semver";

export interface ValidationFailure {
    path: string;
    rule: string;
    message: string;
    action: string;
}

interface Options {
    root: string;
    capabilityPaths: string[];
}

type JsonObject = Record<string, any>;

const schemas = new Set(["skill", "agent", "workflow", "integration"]);

function failure(path: string, rule: string, message: string, action: string): ValidationFailure {
    return { path, rule, message, action };
}

function readJson(path: string): JsonObject {
    return JSON.parse(readFileSync(path, "utf8"));
}

function loadManifest(path: string, failures: ValidationFailure[]): JsonObject | null {
    try {
        const manifest = readJson(path);
        if (manifest === null || typeof manifest !== "object" || Array.isArray(manifest)) throw new Error("Manifest must be a JSON object");
        return manifest;
    } catch (error) {
        failures.push(failure(path, "manifest-json", error instanceof Error ? error.message : String(error), "Fix the JSON syntax and manifest object"));
        return null;
    }
}

function validateSchema(root: string, kind: string, manifest: JsonObject, path: string, failures: ValidationFailure[]): void {
    const schemaPath = join(root, "schemas", `${kind}.schema.json`);
    if (!existsSync(schemaPath)) {
        failures.push(failure(schemaPath, "schema-missing", `No schema exists for kind ${kind}`, "Add the canonical schema"));
        return;
    }
    const schema = readJson(schemaPath);
    const ajv = new Ajv2020({
        allErrors: true,
        strict: false,
        formats: {
            uri: /^[A-Za-z][A-Za-z0-9+.-]*:/,
            date: /^\d{4}-\d{2}-\d{2}$/,
            "date-time": /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/,
        },
    });
    if (!ajv.validateSchema(schema)) {
        failures.push(failure(schemaPath, "schema-invalid", "The canonical schema is not valid JSON Schema", "Fix the schema before validating capabilities"));
        return;
    }
    const validate = ajv.compile(schema);
    if (!validate(manifest)) {
        for (const error of validate.errors ?? []) {
            failures.push(failure(path, "schema", `${error.instancePath || "/"} ${error.message}`, "Fix the manifest field to satisfy the canonical schema"));
        }
    }
}

function requiredSections(manifest: JsonObject): { entrypoint: string; sections: string[] } {
    const definition = manifest.procedure ?? manifest.definition;
    return { entrypoint: definition.entrypoint, sections: definition.requiredSections };
}

function validateEntrypoint(root: string, manifest: JsonObject, manifestPath: string, failures: ValidationFailure[]): void {
    const { entrypoint, sections } = requiredSections(manifest);
    const path = join(root, entrypoint);
    if (!existsSync(path)) {
        failures.push(failure(path, "required-file", `Missing required entrypoint ${entrypoint}`, "Create the entrypoint with the required sections"));
        return;
    }
    const failureCount = failures.length;
    validateContentPath(root, entrypoint, manifestPath, failures);
    if (failures.length > failureCount) return;
    const text = readFileSync(path, "utf8");
    const headings = text.split(/\r?\n/).filter(line => line.startsWith("## ")).map(line => line.slice(3).trim());
    if (JSON.stringify(headings) !== JSON.stringify(sections)) {
        failures.push(failure(path, "required-sections", `Expected sections in order: ${sections.join(", ")}`, "Add or reorder the required sections"));
    }
    if (manifest.kind === "skill") {
        const match = text.match(/^---\n([\s\S]*?)\n---\n/);
        if (!match) {
            failures.push(failure(path, "frontmatter", "Missing YAML frontmatter", "Add name and description frontmatter"));
            return;
        }
        const frontmatter = parse(match[1]);
        if (frontmatter.name !== manifest.name) failures.push(failure(path, "frontmatter-name", `Frontmatter name ${frontmatter.name} does not match ${manifest.name}`, "Align the names"));
        if (frontmatter.description !== manifest.description) failures.push(failure(path, "frontmatter-description", "Frontmatter description does not match capability.json", "Align the descriptions exactly"));
    }
}

export function assertNoSymlinkAncestors(path: string): void {
    const absolute = resolve(path);
    const root = parsePath(absolute).root;
    const parts = relative(root, absolute).split(/[\\/]/).filter(Boolean);
    let current = root;
    for (const part of parts) {
        current = join(current, part);
        let stat: ReturnType<typeof lstatSync>;
        try {
            stat = lstatSync(current);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
            throw new Error(`Unable to inspect path safely (possible cyclic symlink): ${current}`);
        }
        if (stat.isSymbolicLink()) {
            let actual: string;
            try {
                actual = realpathSync(current);
            } catch {
                throw new Error(`Broken or cyclic symlink in path: ${current}`);
            }
            // These fixed aliases are owned by macOS; rejecting them breaks every standard temporary path.
            const systemAlias = process.platform === "darwin" && ((current === "/var" && actual === "/private/var") || (current === "/tmp" && actual === "/private/tmp"));
            if (!systemAlias) throw new Error(`Refusing symlink in path ancestry: ${current}`);
        }
    }
}

function pathIsContained(root: string, path: string): boolean {
    const remainder = relative(root, path);
    return remainder === "" || (!isAbsolute(remainder) && remainder !== ".." && !remainder.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`));
}

function validateContentPath(root: string, value: string, manifestPath: string, failures: ValidationFailure[]): void {
    if (isAbsolute(value) || value.startsWith("~") || value.split(/[\\/]/).includes("..")) {
        failures.push(failure(manifestPath, "unsafe-path", `Unsafe content path ${value}`, "Use a relative path inside the capability directory"));
        return;
    }
    const canonicalRoot = realpathSync(root);
    const parts = value.split(/[\\/]/);
    let current = resolve(root);
    for (let index = 0; index < parts.length; index++) {
        current = join(current, parts[index]);
        let stat: ReturnType<typeof lstatSync>;
        try {
            stat = lstatSync(current);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                failures.push(failure(manifestPath, "missing-reference", `Declared file does not exist: ${value}`, "Create the file or correct the declaration"));
                return;
            }
            throw error;
        }
        if (stat.isSymbolicLink()) {
            let actual: string;
            try {
                actual = realpathSync(current);
            } catch {
                failures.push(failure(current, "symlink-error", `Symbolic link cannot be resolved safely: ${value}`, "Remove broken or cyclic links"));
                return;
            }
            if (!pathIsContained(canonicalRoot, actual)) {
                failures.push(failure(current, "symlink-escape", `Symbolic link escapes the capability directory: ${value}`, "Replace the link with capability-owned content"));
                return;
            }
        } else if (index < parts.length - 1 && !stat.isDirectory()) {
            failures.push(failure(manifestPath, "missing-reference", `Declared path has a non-directory parent: ${value}`, "Correct the path or replace the parent with a directory"));
            return;
        }
    }
    try {
        if (!pathIsContained(canonicalRoot, realpathSync(current))) {
            failures.push(failure(current, "symlink-escape", `Symbolic link escapes the capability directory: ${value}`, "Replace the link with capability-owned content"));
        }
    } catch {
        failures.push(failure(current, "symlink-error", `Symbolic link cannot be resolved safely: ${value}`, "Remove broken or cyclic links"));
    }
}

function validatePaths(root: string, manifest: JsonObject, manifestPath: string, failures: ValidationFailure[]): void {
    const paths = [
        ...(manifest.references ?? []),
        ...(manifest.scripts ?? []),
        ...(manifest.examples ?? []),
        ...(manifest.validation?.scenarios ?? []),
    ];
    for (const value of paths) validateContentPath(root, value, manifestPath, failures);
}

function validateClaims(manifest: JsonObject, manifestPath: string, failures: ValidationFailure[]): void {
    for (const compatibility of manifest.compatibility ?? []) {
        if (compatibility.status !== "Verified") continue;
        for (const evidence of compatibility.evidence ?? []) {
            if (evidence.result !== "passed" || !compatibility.hostVersions.includes(evidence.hostVersion) || compatibility.adapterVersion !== evidence.adapterVersion) {
                failures.push(failure(manifestPath, "compatibility-evidence", `Compatibility evidence for ${compatibility.host} does not match its declared host version, adapter version, or passed result`, "Record consistent successful evidence or lower compatibility"));
            }
        }
    }
    if (manifest.maturity === "Verified" && !(manifest.compatibility ?? []).some((item: JsonObject) => item.status === "Verified")) {
        failures.push(failure(manifestPath, "maturity-verified", "Verified maturity has no Verified host evidence", "Record successful host execution or lower maturity"));
    }
    if (manifest.distribution?.public && manifest.provenance?.redistribution !== "Safe to proceed") {
        failures.push(failure(manifestPath, "public-distribution", `Public distribution requires redistribution approval, found ${manifest.provenance?.redistribution}`, "Set public to false or complete redistribution review"));
    }
}

function validateScripts(root: string, manifest: JsonObject, manifestPath: string, failures: ValidationFailure[]): void {
    const scriptsRoot = join(root, "scripts");
    if (!existsSync(scriptsRoot)) return;
    const declared = new Set(manifest.scripts ?? []);
    const tools = new Set((manifest.dependencies?.tools ?? []).map((tool: JsonObject) => tool.name));
    for (const entry of readdirSync(scriptsRoot, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const path = join(entry.parentPath, entry.name);
        const relativePath = relative(root, path).split("\\").join("/");
        if (!declared.has(relativePath)) {
            failures.push(failure(manifestPath, "undeclared-script", `Script ${relativePath} is not declared in capability.json`, "Add the script to the manifest scripts array"));
        }
        const failureCount = failures.length;
        validateContentPath(root, relativePath, manifestPath, failures);
        if (failures.length > failureCount) continue;
        const shebang = readFileSync(path, "utf8").split(/\r?\n/, 1)[0];
        const tool = shebang.includes("python") ? "python3" : shebang.includes("node") ? "node" : shebang.includes("bash") ? "bash" : null;
        if (tool && !tools.has(tool)) {
            failures.push(failure(manifestPath, "undeclared-tool", `Script ${relativePath} requires ${tool}, but it is not declared as a tool dependency`, "Declare the interpreter in dependencies.tools"));
        }
    }
}

function dependencyIds(manifest: JsonObject): { id: string; required: boolean; version: string; fallback?: string }[] {
    const dependencies = (manifest.dependencies?.capabilities ?? []).map((dependency: JsonObject) => ({ id: dependency.id, required: dependency.required, version: dependency.version, fallback: dependency.fallback }));
    const stages = (manifest.stages ?? []).filter((stage: JsonObject) => stage.type === "capability").map((stage: JsonObject) => ({ id: stage.capability.id, required: stage.required, version: stage.capability.version }));
    return [...dependencies, ...stages];
}

function satisfies(version: string, range: string): boolean {
    new Range(range);
    return semverSatisfies(version, range);
}

function validateDependencies(loaded: { root: string; manifest: JsonObject; path: string }[], failures: ValidationFailure[]): void {
    const byId = new Map(loaded.map(item => [item.manifest.id, item]));
    for (const item of loaded) {
        for (const dependency of dependencyIds(item.manifest)) {
            const target = byId.get(dependency.id);
            if (!target) {
                if (dependency.required) {
                    failures.push(failure(item.path, "missing-dependency", `Required capability ${dependency.id} is not present in the validation set`, "Include the dependency or remove the requirement"));
                } else if (!dependency.fallback) {
                    failures.push(failure(item.path, "optional-dependency-missing", `Optional capability ${dependency.id} is missing and has no fallback`, "Include the dependency or declare a fallback"));
                }
                continue;
            }
            try {
                if (!satisfies(target.manifest.version, dependency.version)) {
                    failures.push(failure(item.path, "dependency-version", `Capability ${dependency.id} ${target.manifest.version} does not satisfy ${dependency.version}`, "Use a compatible capability version or adjust the constraint"));
                }
            } catch {
                failures.push(failure(item.path, "invalid-version-range", `Invalid version range ${dependency.version} for ${dependency.id}`, "Use a supported semantic-version range"));
            }
        }
    }
    const state = new Map<string, number>();
    for (const item of loaded) {
        const visit = (id: string, path: string[]): void => {
            if (state.get(id) === 2) return;
            state.set(id, 1);
            const current = byId.get(id);
            for (const dependency of current ? dependencyIds(current.manifest) : []) {
                if (state.get(dependency.id) === 1) {
                    failures.push(failure(item.path, "dependency-cycle", `Dependency cycle detected: ${[...path, id, dependency.id].join(" -> ")}`, "Remove the cycle by moving shared behavior to a lower-level capability"));
                    return;
                }
                if (state.get(dependency.id) !== 2) visit(dependency.id, [...path, id]);
            }
            state.set(id, 2);
        };
        if (!state.has(item.manifest.id)) visit(item.manifest.id, []);
    }
}


export function validateCapabilities(options: Options): ValidationFailure[] {
    const root = resolve(options.root);
    const failures: ValidationFailure[] = [];
    const loaded: { root: string; manifest: JsonObject; path: string }[] = [];
    for (const input of options.capabilityPaths) {
        const capabilityRoot = resolve(root, input);
        const manifestPath = join(capabilityRoot, "capability.json");
        if (!existsSync(manifestPath)) {
            let linked = false;
            try {
                linked = lstatSync(manifestPath).isSymbolicLink();
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
            }
            if (!linked) {
                failures.push(failure(manifestPath, "required-file", "Missing capability.json", "Create the canonical manifest"));
                continue;
            }
        }
        const manifestFailureCount = failures.length;
        validateContentPath(capabilityRoot, "capability.json", manifestPath, failures);
        if (failures.length > manifestFailureCount) continue;
        const manifest = loadManifest(manifestPath, failures);
        if (!manifest) continue;
        if (!schemas.has(manifest.kind)) {
            failures.push(failure(manifestPath, "schema-kind", `Unsupported capability kind ${manifest.kind}`, "Use skill, agent, workflow, or integration"));
            continue;
        }
        validateSchema(root, manifest.kind, manifest, manifestPath, failures);
        if (failures.some(item => item.path === manifestPath && item.rule === "schema")) continue;
        validateEntrypoint(capabilityRoot, manifest, manifestPath, failures);
        validatePaths(capabilityRoot, manifest, manifestPath, failures);
        validateClaims(manifest, manifestPath, failures);
        validateScripts(capabilityRoot, manifest, manifestPath, failures);
        loaded.push({ root: capabilityRoot, manifest, path: manifestPath });
    }
    const seen = new Map<string, string>();
    for (const item of loaded) {
        const id = item.manifest.id;
        if (seen.has(id)) {
            failures.push(failure(item.path, "duplicate-id", `Capability ID ${id} is also declared at ${seen.get(id)}`, "Keep one authoritative capability ID"));
        } else {
            seen.set(id, item.path);
        }
    }
    validateDependencies(loaded, failures);
    return failures;
}
