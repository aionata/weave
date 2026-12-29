# Installation

Requirements: Node.js 20.19 or newer and a local WEAVE checkout. Python 3 is needed only for workflow examples that declare it.

```sh
npm --prefix packages/validator ci
npm --prefix packages/validator run build
node packages/validator/dist/packages/cli/src/cli.js doctor --host kimi-code --target /path/to/project
node packages/validator/dist/packages/cli/src/cli.js install --host kimi-code --target /path/to/project --id weave.design.find-usage
```

The last command is a dry run. Review the file list, then repeat with `--yes`. Omit `--id` to install Core skills. Pin a selected capability with `--version 1.0.0`.

Use `update` after reviewing a newer checkout and `uninstall` to remove unchanged WEAVE-owned files. Recovery uses `recover --host HOST --target PROJECT` to preview and `--yes` to apply a validated original transaction. Its authoritative record is outside the project in the current user's state directory; set `WEAVE_STATE_HOME` when an isolated state directory is required. The CLI will not overwrite unowned or user-modified files. Claude generates `skills/` with its native plugin manifest, Codex generates `.agents/skills/` with its native plugin manifest, and Kimi uses `.kimi-code/skills` and `.kimi-code/agents`.

Canonical compatibility remains **Untested overall**. The v0.1.1 qualification scope is limited to `weave.industry.ontology-generator`, `weave.quality.automation-test`, and `weave.design.find-usage` on Kimi Code 2.10.0/macOS using synthetic scenarios. Exact candidate hashes and execution evidence are maintained in the external release qualification package. Claude Code, Codex, other capabilities, and other platforms are not covered. Installation and generation success alone do not establish compatibility. See `docs/cli/commands.md` and `docs/compatibility/matrix.md`.
