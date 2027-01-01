# Installation

You need Node.js 20.19 or newer and npm. Some workflows also need Python 3.

Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS (Apple silicon), with synthetic scenarios. Codex, Linux, Windows and live providers are untested. See the [compatibility matrix](../compatibility/matrix.md).

## From the release download

Download `weave-1.0.0.zip` and `weave-1.0.0.zip.sha256` from the [v1.0.0 release](https://github.com/aionata/weave/releases/tag/v1.0.0). The package is prebuilt.

```sh
shasum -a 256 -c weave-1.0.0.zip.sha256
unzip weave-1.0.0.zip -d weave-1.0.0
cd weave-1.0.0
npm --prefix packages/validator ci --ignore-scripts
```

## From a source checkout

```sh
git clone https://github.com/aionata/weave.git
cd weave
npm --prefix packages/validator ci --ignore-scripts
npm --prefix packages/validator run build
```

## Install into a project

Run these from the WEAVE folder. `HOST` is `claude-code`, `codex` or `kimi-code`.

```sh
CLI=packages/validator/dist/packages/cli/src/cli.js
node "$CLI" install --host kimi-code --target /path/to/project
```

This only previews the files. Add `--yes` to write them.

With no `--id`, `install` adds the Core skills and their dependencies. To pick capabilities, repeat `--id`:

```sh
node "$CLI" install --host kimi-code --target /path/to/project --id weave.design.find-usage --yes
```

## Install a whole edition

There is no `--edition` option on `install`. This bash/zsh helper turns edition names into `--id` flags:

```sh
ids() { node "$CLI" list | node -e 'for (const c of JSON.parse(require("fs").readFileSync(0))) if (process.argv.includes(c.edition)) console.log("--id", c.id)' "$@"; }
```

Pick one:

```sh
node "$CLI" install --host kimi-code --target /path/to/project $(ids CORE)
node "$CLI" install --host kimi-code --target /path/to/project $(ids FORGE)
node "$CLI" install --host kimi-code --target /path/to/project $(ids ENTERPRISE)
node "$CLI" install --host kimi-code --target /path/to/project $(ids CORE FORGE ENTERPRISE)
```

Add `--yes` after reviewing the preview. Required dependencies are included.

## Change or remove an installation

A project holds one installation, so a second `install` is refused. Use `update`. Its `--id` list **replaces** the current selection, so name everything you want to keep:

```sh
node "$CLI" update --host kimi-code --target /path/to/project $(ids CORE FORGE) --yes
```

`update` without `--id` keeps the current selection. To remove WEAVE:

```sh
node "$CLI" uninstall --host kimi-code --target /path/to/project --yes
```

Both preview unless you pass `--yes`, and neither overwrites or deletes files you have changed. If an operation is interrupted, see `recover` in [CLI commands](../cli/commands.md).
