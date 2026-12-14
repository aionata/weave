#!/usr/bin/env node
import { resolve } from "node:path";
import { generateCatalogues } from "./generate.js";

const args = process.argv.slice(2);
const index = args.indexOf("--out");
try {
    const root = resolve(import.meta.dirname, "../../../../../..");
    const output = index >= 0 ? resolve(args[index + 1]) : root;
    console.log(JSON.stringify(generateCatalogues(root, output)));
} catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
}
