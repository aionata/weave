# Synthetic ontology-generator workflow

Install the capability and its required discovery-analysis dependency into a disposable target with the canonical CLI:

```sh
node packages/validator/dist/packages/cli/src/cli.js install --host kimi-code --target /tmp/ontology-consumer --id weave.industry.ontology-generator --yes
```

From a source checkout, the exact runner invocation is:

```sh
node enterprise/skills/discovery/ontology-generator/scripts/run-workflow.mjs --scope enterprise/skills/discovery/ontology-generator/examples/scope.json --out /tmp/ontology-output
```

The equivalent installed invocation from `/tmp/ontology-consumer` is:

```sh
node .kimi-code/skills/ontology-generator/scripts/run-workflow.mjs --scope .kimi-code/skills/ontology-generator/examples/scope.json --out /tmp/ontology-output-installed
```

Use a new empty output directory for each run. Expect canonical scope JSON, JSON-LD, Turtle, SHACL, GraphML, Mermaid, JSON and Markdown discovery context, interactive HTML, and a validation report. The report is valid only when semantic validation has no errors; human review remains required.

Open `ontology.html` locally to inspect provenance and uncertainty, edit the model, compare versions, review parent impacts, and download validated scope JSON. Keep the proposed patient-experience initiative proposed until a reviewer accepts it. Correct any reported duplicate IDs, missing endpoints, invalid hierarchy, or malformed JSON before regeneration.
