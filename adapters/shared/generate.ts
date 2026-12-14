import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, posix, relative, resolve } from "node:path";
import { discoverCapabilities, type Manifest } from "../../packages/registry/src/generate.js";
import { assertNoSymlinkAncestors, validateCapabilities } from "../../packages/validator/src/validate.js";

export type Host = "claude-code" | "codex" | "kimi-code";
export const adapterDefinitions = {
    "claude-code": { version: "0.1.0", hostVersion: "2.1.308", skillRoot: "skills", agentRoot: "agents", features: { skills: "native", agents: "native", hooks: "explicit-config", orchestration: "sequential-fallback" } },
    codex: { version: "0.1.1", hostVersion: "0.177.3", skillRoot: ".agents/skills", agentRoot: "weave/agent-fallbacks", features: { skills: "native", agents: "manual-fallback", hooks: "manual-fallback", orchestration: "sequential-fallback" } },
    "kimi-code": { version: "0.1.0", hostVersion: null, skillRoot: ".kimi-code/skills", agentRoot: ".kimi-code/agents", features: { skills: "native", agents: "native", hooks: "user-config-only", orchestration: "sequential-fallback" } },
} as const;

interface Options { root: string; host: Host; output: string; ids?: string[] }
interface AdapterReport {
    host: Host;
    hostVersion: string | null;
    adapterVersion: string;
    capabilities: { id: string; version: string; kind: string }[];
    files: string[];
    fallbacks: string[];
    compatibility: Record<string, unknown>;
}
interface SourceFile { relativePath: string; source: string }
interface OutputOperation { path: string; source?: string; sourceRoot?: string; content?: string }

function lstat(path: string): ReturnType<typeof lstatSync> | null {
    try {
        return lstatSync(path);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
    }
}

function contained(root: string, path: string): boolean {
    const remainder = relative(root, path);
    return remainder === "" || (!isAbsolute(remainder) && remainder !== ".." && !remainder.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`));
}

function assertOutputRoot(output: string): void {
    assertNoSymlinkAncestors(output);
    const stat = lstat(resolve(output));
    if (stat && !stat.isDirectory()) throw new Error("Adapter output is not a directory");
}

function safeOutputPath(output: string, path: string): string {
    if (!path || path === "." || path.includes("\0") || path.startsWith("~") || isAbsolute(path) || path.split(/[\\/]/).includes("..")) throw new Error(`Unsafe adapter destination: ${path}`);
    const root = resolve(output);
    const destination = resolve(root, ...path.split(/[\\/]/));
    if (!contained(root, destination) || destination === root) throw new Error(`Adapter destination escapes output: ${path}`);
    let current = root;
    for (const part of path.split(/[\\/]/)) {
        current = join(current, part);
        const stat = lstat(current);
        if (!stat) continue;
        if (stat.isSymbolicLink()) throw new Error(`Refusing symlink in adapter destination: ${path}`);
        if (current !== destination && !stat.isDirectory()) throw new Error(`Adapter destination parent is not a directory: ${path}`);
    }
    return destination;
}

function containedSource(root: string, path: string): string {
    const canonicalRoot = realpathSync(root);
    const actual = realpathSync(path);
    if (!contained(canonicalRoot, actual)) throw new Error(`Symbolic link escapes the capability directory: ${path}`);
    return actual;
}

function sourceFiles(root: string): SourceFile[] {
    const files: SourceFile[] = [];
    const visit = (directory: string, ancestors: Set<string>): void => {
        const actual = containedSource(root, directory);
        if (ancestors.has(actual)) throw new Error(`Symbolic link cycle in capability: ${directory}`);
        const nextAncestors = new Set(ancestors).add(actual);
        for (const entry of readdirSync(directory, { withFileTypes: true })) {
            if (entry.name === "__pycache__" || entry.name.endsWith(".pyc")) continue;
            const path = join(directory, entry.name);
            const relativePath = relative(root, path).split("\\").join("/");
            if (entry.isDirectory()) visit(path, nextAncestors);
            else if (entry.isSymbolicLink()) {
                const target = containedSource(root, path);
                if (statSync(target).isDirectory()) visit(path, nextAncestors);
                else if (statSync(target).isFile()) files.push({ relativePath, source: target });
                else throw new Error(`Unsupported linked capability content: ${path}`);
            } else if (entry.isFile()) files.push({ relativePath, source: containedSource(root, path) });
            else throw new Error(`Unsupported capability content: ${path}`);
        }
    };
    visit(root, new Set());
    return files.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
}

export function generateAdapter(options: Options): AdapterReport {
    const definition = adapterDefinitions[options.host];
    const output = resolve(options.output);
    const outputExisted = existsSync(output);
    if (outputExisted && readdirSync(output).length) throw new Error("Adapter output must be empty");
    assertOutputRoot(output);
    const all = discoverCapabilities(options.root);
    const byId = new Map(all.map(item => [item.id, item]));
    const selected = new Map<string, Manifest>();
    const add = (id: string): void => {
        const capability = byId.get(id);
        if (!capability) throw new Error(`Unknown capability ${id}`);
        if (selected.has(id)) return;
        selected.set(id, capability);
        for (const dependency of capability.dependencies?.capabilities ?? []) if (dependency.required) add(dependency.id);
        for (const dependency of capability.dependencies?.integrations ?? []) if (dependency.required) add(dependency.id);
        if (capability.kind === "workflow") for (const stage of capability.stages ?? []) if (stage.type === "capability" && stage.required) add(stage.capability.id);
    };
    for (const id of options.ids ?? all.filter(item => item.kind === "skill").map(item => item.id)) add(id);
    const failures = validateCapabilities({ root: options.root, capabilityPaths: [...selected.values()].map(item => item.path) });
    if (failures.length) throw new Error(`Adapter validation failed:\n${failures.map(item => `${item.path}: ${item.message}`).join("\n")}`);

    const operations: OutputOperation[] = [];
    const fallbacks: string[] = [];
    for (const capability of selected.values()) {
        if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(capability.name) || capability.name.length > 64) throw new Error(`Invalid capability name: ${capability.name}`);
        const source = resolve(options.root, capability.path);
        if (capability.kind === "skill" || capability.kind === "agent" || capability.kind === "workflow") {
            const base = capability.kind === "skill" ? definition.skillRoot : capability.kind === "agent" ? definition.agentRoot : "weave/workflows";
            for (const file of sourceFiles(source)) operations.push({ path: posix.join(base, capability.name, file.relativePath), source: file.source, sourceRoot: source });
            if (capability.kind === "agent" && options.host === "codex") fallbacks.push(`Run agent ${capability.name} sequentially in the main session`);
            if (capability.kind === "workflow") fallbacks.push(`Execute workflow ${capability.name} sequentially with durable artifacts`);
        } else {
            for (const file of sourceFiles(source)) operations.push({ path: posix.join("weave/integrations", capability.name, file.relativePath), source: file.source, sourceRoot: source });
            operations.push({ path: posix.join("weave/integrations", `${capability.name}.json`), content: JSON.stringify({ id: capability.id, version: capability.version, definition: capability.definition, dependencies: capability.dependencies }, null, 2) + "\n" });
            fallbacks.push(`Configure integration ${capability.name} explicitly; no credentials or MCP tool names were generated`);
        }
    }
    for (const notice of ["LICENSE", "THIRD_PARTY_NOTICES.md"]) operations.push({ path: notice, content: readFileSync(resolve(options.root, notice), "utf8") });
    if (options.host === "claude-code") operations.push({ path: ".claude-plugin/plugin.json", content: JSON.stringify({ name: "weave", version: "0.1.0", description: "WEAVE generated capabilities" }, null, 2) + "\n" });
    if (options.host === "codex") operations.push({ path: ".codex-plugin/plugin.json", content: JSON.stringify({ name: "weave", version: "0.1.0", description: "WEAVE generated capabilities", skills: "./.agents/skills" }, null, 2) + "\n" });
    const compatibility = { schemaVersion: "weave.compatibility/v1", host: options.host, status: "Untested", hostVersions: definition.hostVersion ? [definition.hostVersion] : [], adapterVersion: definition.version, evidence: [], features: definition.features, notes: ["Generation tests are not real host execution evidence"] };
    operations.push({ path: "compatibility.json", content: JSON.stringify(compatibility, null, 2) + "\n" });
    const files = [...operations.map(item => item.path), "weave-generation.json"].sort();
    const report = { schemaVersion: "weave.adapter.generation/v1", host: options.host, hostVersion: definition.hostVersion, adapterVersion: definition.version, capabilities: [...selected.values()].map(item => ({ id: item.id, version: item.version, kind: item.kind })), files, fallbacks, compatibility };
    operations.push({ path: "weave-generation.json", content: JSON.stringify(report, null, 2) + "\n" });

    const destinations = new Set<string>();
    for (const operation of operations) {
        safeOutputPath(output, operation.path);
        if (destinations.has(operation.path)) throw new Error(`Duplicate adapter destination: ${operation.path}`);
        destinations.add(operation.path);
        if (operation.source && operation.sourceRoot) containedSource(operation.sourceRoot, operation.source);
    }

    const created: string[] = [];
    try {
        for (const operation of operations) {
            const target = safeOutputPath(output, operation.path);
            mkdirSync(dirname(target), { recursive: true });
            safeOutputPath(output, operation.path);
            if (operation.source && operation.sourceRoot) containedSource(operation.sourceRoot, operation.source);
            if (operation.source) copyFileSync(operation.source, target, constants.COPYFILE_EXCL);
            else if (operation.content !== undefined) writeFileSync(target, operation.content, { flag: "wx" });
            else throw new Error(`Missing adapter output content: ${operation.path}`);
            created.push(target);
        }
    } catch (error) {
        for (const path of created.reverse()) {
            rmSync(path, { force: true });
            let directory = dirname(path);
            while (directory !== output && contained(output, directory)) {
                if (readdirSync(directory).length) break;
                rmSync(directory);
                directory = dirname(directory);
            }
        }
        if (!outputExisted && existsSync(output) && readdirSync(output).length === 0) rmSync(output);
        throw error;
    }
    return report;
}
