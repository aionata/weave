#!/usr/bin/env node
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { generateContext } from "./lib/context.mjs";
import { renderOntologyHtml } from "./lib/html.mjs";
import { normalizeScope } from "./lib/model.mjs";
import { serializeOntology } from "./lib/serialize.mjs";
import { validateOntology } from "./lib/validation.mjs";
import { assertNoSecrets } from "./lib/safety.mjs";
import validateScopeSchema from "./lib/schema.cjs";

function argumentsFrom(argv) {
    if (argv.length !== 4) throw new Error("Usage: node run-workflow.mjs --scope <path> --out <empty-dir>");
    const options = {};
    for (let index = 0; index < argv.length; index += 2) {
        const name = argv[index];
        const value = argv[index + 1];
        if (!["--scope", "--out"].includes(name) || options[name] || !value || value.startsWith("--")) {
            throw new Error("Usage: node run-workflow.mjs --scope <path> --out <empty-dir>");
        }
        options[name] = value;
    }
    if (!options["--scope"] || !options["--out"]) throw new Error("Usage: node run-workflow.mjs --scope <path> --out <empty-dir>");
    return { scope: resolve(options["--scope"]), out: resolve(options["--out"]) };
}

function prepareOutput(path, create = true) {
    if (existsSync(path)) {
        const stat = lstatSync(path);
        if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error("Output must be a real directory; existing work was preserved");
        if (readdirSync(path).length > 0) throw new Error("Output directory must be empty; existing work was preserved");
    } else if (create) {
        mkdirSync(path, { recursive: true });
    }
    return path;
}

function writeExclusive(output, name, content) {
    writeFileSync(join(output, name), content, { flag: "wx" });
}

function diagnostic(error) {
    return error instanceof Error ? error.message : String(error);
}

function fail(output, errors) {
    const messages = errors.map(diagnostic);
    const report = {
        schemaVersion: "weave.ontology.validation/v1",
        status: "invalid",
        errors: messages,
        diagnostics: messages.map(message => ({ message, action: "Correct the identified scope or output issue and rerun with an empty output directory." })),
    };
    if (output) {
        try {
            writeExclusive(output, "validation.json", JSON.stringify(report, null, 2) + "\n");
        } catch (error) {
            console.error(`Could not write validation diagnostics; existing work was preserved: ${diagnostic(error)}`);
        }
    }
    for (const message of messages) console.error(message);
    process.exitCode = 1;
}

let options;
let output;
try {
    options = argumentsFrom(process.argv.slice(2));
    prepareOutput(options.out, false);
    let input;
    try {
        input = JSON.parse(readFileSync(options.scope, "utf8"));
    } catch (error) {
        if (error instanceof SyntaxError) throw new Error("Invalid scope JSON: correct the JSON syntax and rerun.");
        throw new Error(`Unable to read scope JSON: ${diagnostic(error)}`);
    }
    assertNoSecrets(input);
    output = prepareOutput(options.out);
    if (!validateScopeSchema(input)) {
        const errors = validateScopeSchema.errors.map(error => `schema ${error.instancePath || "/"}: ${error.message}`);
        fail(output, errors);
    } else {
        const model = normalizeScope(input);
        const errors = validateOntology(model);
        if (errors.length) {
            fail(output, errors);
        } else {
            const serialized = serializeOntology(model);
            const artifacts = {
                "discovery-context.json": JSON.stringify(generateContext(model), null, 2) + "\n",
                "discovery-context.md": serialized.markdown,
                "ontology.graphml": serialized.graphml,
                "ontology.html": renderOntologyHtml(model),
                "ontology.jsonld": serialized.jsonld,
                "ontology.mmd": serialized.mermaid,
                "ontology.shacl.ttl": serialized.shacl,
                "ontology.ttl": serialized.turtle,
                "scope.json": JSON.stringify(model, null, 2) + "\n",
            };
            const report = {
                schemaVersion: "weave.ontology.validation/v1",
                status: "valid",
                ontologyId: model.id,
                version: model.version,
                errors: [],
                humanReview: "required",
                artifacts: [...Object.keys(artifacts), "validation.json"],
            };
            for (const [name, content] of Object.entries(artifacts)) writeExclusive(output, name, content);
            writeExclusive(output, "validation.json", JSON.stringify(report, null, 2) + "\n");
            console.log(JSON.stringify({ status: "valid", output }));
        }
    }
} catch (error) {
    fail(output, [error]);
}
