import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { validateCapabilities } from "../../validator/src/validate.js";

export type Manifest = Record<string, any> & { path: string };

function assertManifestContained(capabilityRoot: string, manifestPath: string): void {
    const canonicalRoot = realpathSync(capabilityRoot);
    let actual: string;
    try {
        actual = realpathSync(manifestPath);
    } catch {
        throw new Error(`Capability manifest symlink is broken or cyclic: ${manifestPath}`);
    }
    const remainder = relative(canonicalRoot, actual);
    if (remainder === ".." || remainder.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) || isAbsolute(remainder)) throw new Error(`Capability manifest escapes its capability directory: ${manifestPath}`);
}

export function discoverCapabilities(root: string): Manifest[] {
    const capabilities: Manifest[] = [];
    for (const edition of ["core", "forge", "enterprise"]) {
        const base = resolve(root, edition);
        if (!existsSync(base)) continue;
        const visit = (directory: string): void => {
            for (const entry of readdirSync(directory, { withFileTypes: true })) {
                const path = join(directory, entry.name);
                if (entry.isDirectory()) visit(path);
                else if (entry.name === "capability.json") {
                    assertManifestContained(directory, path);
                    capabilities.push({ ...JSON.parse(readFileSync(path, "utf8")), path: relative(root, directory).split("\\").join("/") });
                }
            }
        };
        visit(base);
    }
    capabilities.sort((left, right) => left.id.localeCompare(right.id));
    const ids = new Set<string>();
    for (const capability of capabilities) {
        if (ids.has(capability.id)) throw new Error(`Duplicate capability ID ${capability.id}`);
        ids.add(capability.id);
    }
    return capabilities;
}

function entry(capability: Manifest): Record<string, unknown> {
    return {
        id: capability.id,
        kind: capability.kind,
        name: capability.name,
        version: capability.version,
        edition: capability.edition,
        summary: capability.summary,
        description: capability.description,
        maturity: capability.maturity,
        path: capability.path,
        categories: capability.distribution?.categories ?? [],
        tags: capability.distribution?.tags ?? [],
        bundles: capability.distribution?.bundles ?? [],
        dependencies: capability.dependencies ?? { capabilities: [], tools: [], integrations: [] },
        compatibility: capability.compatibility ?? [],
        license: capability.provenance?.redistribution === "Safe to proceed" ? "MIT" : "REDISTRIBUTION_REVIEW_REQUIRED",
    };
}

export function generateCatalogues(root: string, output: string, input?: string): { capabilities: number; packs: number; duplicateIds: number } {
    let capabilities: Manifest[];
    if (input) {
        capabilities = JSON.parse(readFileSync(input, "utf8")).capabilities;
        const ids = new Set<string>();
        for (const capability of capabilities) {
            if (ids.has(capability.id)) throw new Error(`Duplicate capability ID ${capability.id}`);
            ids.add(capability.id);
        }
    } else {
        capabilities = discoverCapabilities(root);
        const failures = validateCapabilities({ root, capabilityPaths: capabilities.map(item => item.path) });
        if (failures.length) throw new Error(`Registry validation failed:\n${failures.map(item => `${item.path}: ${item.message}`).join("\n")}`);
    }
    mkdirSync(join(output, "catalogs"), { recursive: true });
    const entries = capabilities.map(entry);
    const registry = { schemaVersion: "weave.registry/v1", generatedBy: "packages/registry/src/generate.ts", capabilities: entries };
    writeFileSync(join(output, "registry.json"), JSON.stringify(registry, null, 2) + "\n");
    const writeCatalog = (name: string, selected: Record<string, unknown>[]): void => {
        writeFileSync(join(output, "catalogs", `${name}.json`), JSON.stringify({ schemaVersion: "weave.catalog/v1", edition: name === "all" ? null : name.toUpperCase(), capabilities: selected }, null, 2) + "\n");
    };
    writeCatalog("all", entries);
    for (const edition of ["core", "forge", "enterprise"]) writeCatalog(edition, entries.filter(item => item.edition === edition.toUpperCase()));
    const packsRoot = resolve(root, "industry-packs");
    const packs = existsSync(packsRoot) ? readdirSync(packsRoot, { withFileTypes: true }).filter(item => item.isDirectory() && item.name !== "scripts").map(item => {
        const path = join(packsRoot, item.name, "pack.json");
        const manifest = JSON.parse(readFileSync(path, "utf8"));
        return { id: manifest.id, name: manifest.name, version: manifest.version, summary: manifest.summary, path: `industry-packs/${item.name}`, dependencies: manifest.dependencies, compatibility: manifest.compatibility, license: manifest.license, categories: ["Industry pack"], tags: [item.name], maturity: manifest.status };
    }).sort((left, right) => left.id.localeCompare(right.id)) : [];
    writeFileSync(join(output, "catalogs", "industry-packs.json"), JSON.stringify({ schemaVersion: "weave.catalog/v1", packs }, null, 2) + "\n");
    return { capabilities: entries.length, packs: packs.length, duplicateIds: 0 };
}
