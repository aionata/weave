#!/usr/bin/env node
import { resolve } from "node:path";
import { validateCapabilities } from "./validate.js";

const examples = [
    "templates/skill/command-output-log",
    "templates/agent/repository-reviewer",
    "templates/workflow/change-review",
    "templates/integration/issue-tracker",
];

const [root = process.cwd(), ...requested] = process.argv.slice(2);
const targets = requested.length > 0 ? requested : examples;
const failures = validateCapabilities({ root, capabilityPaths: targets });
const reported = new Set<(typeof failures)[number]>();

for (const target of targets) {
    const capabilityRoot = resolve(root, target);
    const ownFailures = failures.filter(failure => failure.path === capabilityRoot || failure.path.startsWith(`${capabilityRoot}/`));
    if (ownFailures.length === 0) {
        console.log(JSON.stringify({ kind: "PASS", path: capabilityRoot }));
    } else {
        for (const failure of ownFailures) {
            reported.add(failure);
            console.log(JSON.stringify({ kind: "FAIL", ...failure }));
        }
    }
}
for (const failure of failures) {
    if (!reported.has(failure)) console.log(JSON.stringify({ kind: "FAIL", ...failure }));
}
console.log(JSON.stringify({ kind: "SUMMARY", capabilities: targets.length, failures: failures.length }));
process.exitCode = failures.length > 0 ? 1 : 0;
