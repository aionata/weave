#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { installCapabilities, inspectProtectedRecovery, recoverInstallation, uninstallCapabilities } from "./install.js";
import { discoverCapabilities } from "../../registry/src/generate.js";
import { validateCapabilities } from "../../validator/src/validate.js";
import type { Host } from "../../../adapters/shared/generate.js";

const root = resolve(import.meta.dirname, "../../../../../..");
const args = process.argv.slice(2);
const command = args[0];
const value = (name: string): string | undefined => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : undefined;
};
const values = (name: string): string[] => args.flatMap((item, index) => item === name ? [args[index + 1]] : []);
const output = (data: unknown): void => console.log(JSON.stringify(data, null, 2));
const registry = (): Record<string, any>[] => JSON.parse(readFileSync(resolve(root, "registry.json"), "utf8")).capabilities;
const usage = `Usage: weave <command> [options]

Commands:
  list [--edition CORE|FORGE|ENTERPRISE] [--tag TAG]
  search QUERY [--edition EDITION] [--tag TAG]
  info ID
  install --host HOST --target PROJECT [--id ID ...] [--version X.Y.Z] [--yes]
  update --host HOST --target PROJECT [--id ID ...] [--yes]
  uninstall --host HOST --target PROJECT [--yes]
  recover --host HOST --target PROJECT [--yes]
  validate
  doctor --host HOST --target PROJECT
  compatibility [--host HOST]
  help

Options:
  --host       claude-code, codex, or kimi-code
  --target     Installation project directory
  --id         Capability ID; repeat for multiple selections
  --version    Exact selected capability version
  --yes        Authorize reviewed filesystem changes
  --edition    Filter by CORE, FORGE, or ENTERPRISE
  --tag        Filter by registry tag
  --help       Show this help
`;

try {
    if (command === "--help" || command === "-h" || command === "help") {
        console.log(usage);
    } else if (command === "list" || command === "search") {
        const query = command === "search" ? args[1]?.toLowerCase() : undefined;
        const edition = value("--edition")?.toUpperCase();
        const tag = value("--tag");
        const items = registry().filter(item => (!edition || item.edition === edition) && (!tag || item.tags.includes(tag)) && (!query || `${item.id} ${item.name} ${item.summary} ${item.description} ${item.tags.join(" ")}`.toLowerCase().includes(query)));
        output(items);
    } else if (command === "info") {
        const item = registry().find(item => item.id === args[1]);
        if (!item) throw new Error(`Unknown capability ${args[1]}`);
        output(item);
    } else if (command === "compatibility") {
        const host = value("--host");
        output(registry().flatMap(item => item.compatibility.filter((entry: Record<string, unknown>) => !host || entry.host === host).map((entry: Record<string, unknown>) => ({ id: item.id, version: item.version, ...entry }))));
    } else if (command === "install" || command === "update") {
        const host = value("--host") as Host;
        const target = value("--target");
        if (!["claude-code", "codex", "kimi-code"].includes(host) || !target) throw new Error("--host and --target are required");
        output(installCapabilities({ root, target: resolve(target), host, ids: values("--id"), version: value("--version"), approve: args.includes("--yes"), update: command === "update" }));
    } else if (command === "uninstall") {
        const host = value("--host") as Host;
        const target = value("--target");
        if (!host || !target) throw new Error("--host and --target are required");
        if (values("--id").length) throw new Error("Selective/individual uninstall is unsupported; omit --id for a reviewed whole-host uninstall");
        output(uninstallCapabilities(resolve(target), host, args.includes("--yes")));
    } else if (command === "validate") {
        const capabilities = discoverCapabilities(root);
        const failures = validateCapabilities({ root, capabilityPaths: capabilities.map(item => item.path) });
        output({ capabilities: capabilities.length, failures });
        if (failures.length) process.exitCode = 1;
    } else if (command === "recover") {
        const host = value("--host") as Host;
        const target = value("--target");
        if (!["claude-code", "codex", "kimi-code"].includes(host) || !target) throw new Error("--host and --target are required");
        output(recoverInstallation(resolve(target), host, args.includes("--yes")));
    } else if (command === "doctor") {
        const host = value("--host") as Host;
        const target = value("--target");
        if (!host || !target) throw new Error("--host and --target are required");
        const executable = host === "kimi-code" ? "kimi" : host;
        const detected = spawnSync(executable, ["--version"], { encoding: "utf8" });
        const protectedRecovery = inspectProtectedRecovery(target, host as Host);
        const recoveryRequired = existsSync(resolve(target, ".weave/recovery/active.json")) || protectedRecovery.recoveryRequired;
        const manualReviewRequired = protectedRecovery.manualReviewRequired;
        const recoveryStatus = manualReviewRequired ? "manual-review-required" : recoveryRequired ? "recovery-required" : "none";
        output({ host, hostInstalled: !detected.error, hostVersion: detected.error ? null : detected.stdout.trim(), target: resolve(target), targetExists: existsSync(resolve(target)), recoveryRequired, manualReviewRequired, recoveryStatus, recoveryDiagnostic: protectedRecovery.diagnostic, node: process.version, compatibility: "Untested", note: "CLI detection and structural validation are not host execution verification; doctor never recovers or modifies files" });
    } else {
        console.error(usage);
        process.exitCode = 2;
    }
} catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
}
