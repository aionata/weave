#!/usr/bin/env node
import { resolve } from "node:path";
import { generateAdapter, type Host } from "./generate.js";

const args = process.argv.slice(2);
const value = (name: string): string | undefined => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : undefined;
};
const host = value("--host") as Host;
const output = value("--out");
if (!["claude-code", "codex", "kimi-code"].includes(host) || !output) {
    console.error("Usage: adapter --host claude-code|codex|kimi-code --out EMPTY_DIRECTORY [--id CAPABILITY_ID]");
    process.exit(2);
}
try {
    const ids = args.flatMap((item, index) => item === "--id" ? [args[index + 1]] : []);
    const report = generateAdapter({ root: resolve(import.meta.dirname, "../../../../.."), host, output: resolve(output), ids: ids.length ? ids : undefined });
    console.log(JSON.stringify({ host, capabilities: report.capabilities.length, status: report.compatibility.status, output: resolve(output) }));
} catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
}
