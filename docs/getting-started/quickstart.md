# Quickstart

First set up WEAVE from the release download or a source checkout: see [installation](installation.md). Run the commands below from the WEAVE folder.

## Find a capability

```sh
CLI=packages/validator/dist/packages/cli/src/cli.js
node "$CLI" search design
node "$CLI" info weave.design.find-usage
node "$CLI" list --edition CORE
```

## Install one

```sh
mkdir -p /tmp/weave-target
node "$CLI" install --host kimi-code --target /tmp/weave-target --id weave.design.find-usage
```

Review the planned files, then repeat with `--yes`. The skill lands in `/tmp/weave-target/.kimi-code/skills/find-usage/SKILL.md`.

## Run a workflow example

Workflow runners work from an installed project:

```sh
mkdir -p /tmp/weave-poc
node "$CLI" install --host kimi-code --target /tmp/weave-poc --id weave.enterprise.problem-to-poc --yes
cd /tmp/weave-poc
python3 weave/workflows/problem-to-poc/scripts/run-workflow.py \
  --brief weave/workflows/problem-to-poc/examples/brief.md \
  --out /tmp/weave-poc-output
```

Use a new, empty output folder. The example runs locally on synthetic data. It does not show that anything is ready for production.

## Check a source checkout

```sh
npm --prefix packages/validator test
```

More: [workflow development](../workflow-development/README.md).
