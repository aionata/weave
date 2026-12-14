import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, relative, resolve, dirname, isAbsolute } from "node:path";

const core = resolve(import.meta.dirname, "..");
const capabilities = [];
for (const root of [join(core, "skills"), join(core, "integrations")]) {
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
        if (entry.name !== "capability.json") continue;
        const path = join(entry.parentPath, entry.name);
        const capabilityRoot = realpathSync(entry.parentPath);
        let actual;
        try {
            actual = realpathSync(path);
        } catch {
            throw new Error(`Capability manifest symlink is broken or cyclic: ${path}`);
        }
        const remainder = relative(capabilityRoot, actual);
        if (remainder === ".." || remainder.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) || isAbsolute(remainder)) throw new Error(`Capability manifest escapes its capability directory: ${path}`);
        const manifest = JSON.parse(readFileSync(path, "utf8"));
        capabilities.push({
            id: manifest.id,
            kind: manifest.kind,
            name: manifest.name,
            version: manifest.version,
            edition: manifest.edition,
            maturity: manifest.maturity,
            path: relative(core, dirname(path)).split("\\").join("/"),
            dependencies: {
                capabilities: (manifest.dependencies?.capabilities ?? []).map(item => ({
                    id: item.id,
                    version: item.version,
                    required: item.required,
                    ...(item.fallback ? { fallback: item.fallback } : {}),
                })),
                integrations: (manifest.dependencies?.integrations ?? []).map(item => ({
                    id: item.id,
                    required: item.required,
                    operations: item.operations,
                    credentialNames: item.credentialNames,
                    ...(item.fallback ? { fallback: item.fallback } : {}),
                })),
            },
            compatibility: (manifest.compatibility ?? []).map(item => ({ host: item.host, status: item.status })),
        });
    }
}
capabilities.sort((left, right) => left.id.localeCompare(right.id));
const ids = new Set();
for (const capability of capabilities) {
    if (ids.has(capability.id)) throw new Error(`Duplicate capability ID: ${capability.id}`);
    ids.add(capability.id);
}
const registry = { schemaVersion: "weave.registry/v1", capabilities };
writeFileSync(join(core, "registry.json"), JSON.stringify(registry, null, 2) + "\n");
console.log(JSON.stringify({ capabilities: capabilities.length, registry: join(core, "registry.json") }));
