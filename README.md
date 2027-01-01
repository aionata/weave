# WEAVE

*by Aionata Labs*

**Build once. Weave together. Reuse everywhere.**

WEAVE is a library of skills, workflows and integrations for AI coding assistants, with a command-line tool that installs them into your project.

- 75 capabilities: 58 skills, 11 workflows, 6 integrations.
- Works with Claude Code and Kimi Code. A Codex adapter is included but untested.
- Every install is previewed first. Your own files are never overwritten.

## Editions

| Edition | What it covers | Capabilities |
|---|---|---:|
| Core | Everyday engineering skills and provider-neutral integrations | 27 |
| Forge | Product and consulting delivery | 16 |
| Enterprise | Discovery, solution design, evaluation and production transition | 32 |

## Install

You need Node.js 20.19 or newer and Python 3. Download `weave-1.0.0.zip` and its checksum from the [latest release](https://github.com/aionata/weave/releases/tag/v1.0.0). The download is prebuilt.

```sh
shasum -a 256 -c weave-1.0.0.zip.sha256
unzip weave-1.0.0.zip -d weave-1.0.0
npm --prefix weave-1.0.0/packages/validator ci --ignore-scripts

CLI=weave-1.0.0/packages/validator/dist/packages/cli/src/cli.js
node $CLI list
node $CLI install --host claude-code --target /path/to/project --id weave.design.find-usage
```

The last command shows what would change. Add `--yes` to apply it, or use `--host kimi-code` for Kimi Code.

More: [installation](docs/getting-started/installation.md), [quickstart](docs/getting-started/quickstart.md), [CLI commands](docs/cli/commands.md).

## Compatibility

Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 on macOS (Apple silicon), using synthetic scenarios. Codex, Linux, Windows and live providers are untested. See the [compatibility matrix](docs/compatibility/matrix.md).

## Help

- Bugs and questions: [GitHub Issues](https://github.com/aionata/weave/issues).
- Security problems: [report privately](https://github.com/aionata/weave/security/advisories/new), not in an issue. See [SECURITY.md](SECURITY.md).

[Contributing](CONTRIBUTING.md) · [Roadmap](docs/roadmap.md) · [MIT License](LICENSE)
