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

All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS arm64, against synthetic scenarios and fake providers on the initial v1.0.0 internal candidate. Claude Code: all 120 declared scenarios passed, one session each (three after a rerun that followed two test-check fixes and one clarified field). Kimi Code: two sessions per capability. Records are held in the external qualification package, not in this repository. Codex, Linux, Windows, live providers, and production use remain Untested. Installation and generation success alone do not establish compatibility. See `docs/cli/commands.md` and `docs/compatibility/matrix.md`.
