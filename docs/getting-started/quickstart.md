# Quickstart

## Validate the checkout

Use Node.js 20.19 or newer:

```sh
npm --prefix packages/validator ci
npm --prefix packages/validator test
npm --prefix packages/validator run build
node packages/validator/dist/packages/registry/src/cli.js
```

This validates canonical manifests, executes script/workflow fixtures, tests adapters and the CLI, and regenerates deterministic catalogues. It does not contact external providers.

## Find a capability

```sh
CLI=packages/validator/dist/packages/cli/src/cli.js
node "$CLI" search "design"
node "$CLI" info weave.design.find-usage
node "$CLI" compatibility --host claude-code
```

Search supports edition and tag filters through `list`. Registry license fields indicate review status; they are not a grant of rights.

## Install into a synthetic target

```sh
mkdir -p /tmp/weave-target
node "$CLI" install --host kimi-code --target /tmp/weave-target --id weave.design.find-usage
```

Review the planned files. Repeat with `--yes` to install, then inspect `.kimi-code/skills/find-usage/SKILL.md` in the target. Use `update` after reviewing repository changes and `uninstall` to remove unchanged owned files. Never force either operation over user modifications.

## Run a workflow example

```sh
python3 enterprise/workflows/solution-evaluation/scripts/run-workflow.py \
  --candidate examples/enterprise/solution-evaluation/candidate.json \
  --out /tmp/weave-evaluation-demo
```

Use a new empty output directory. The generated report separates measured local execution from estimated business inputs and is not production certification. More setup is in [installation](installation.md) and [workflow development](../workflow-development/README.md).
