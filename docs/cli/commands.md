# CLI commands

Run from the WEAVE folder after [installation](../getting-started/installation.md):

```sh
node packages/validator/dist/packages/cli/src/cli.js <command> [options]
```

| Command | What it does |
|---|---|
| `list [--edition CORE\|FORGE\|ENTERPRISE] [--tag TAG]` | List capabilities |
| `search QUERY [--edition EDITION] [--tag TAG]` | Search IDs, names, descriptions and tags |
| `info ID` | Show one capability |
| `install --host HOST --target PROJECT [--id ID ...] [--version X.Y.Z] [--yes]` | Install. Without `--id`, installs Core skills and their dependencies |
| `update --host HOST --target PROJECT [--id ID ...] [--yes]` | Update. Without `--id`, keeps the selection; with `--id`, replaces it |
| `uninstall --host HOST --target PROJECT [--yes]` | Remove the whole installation for a host |
| `recover --host HOST --target PROJECT [--yes]` | Undo an interrupted install, update or uninstall |
| `validate` | Check all capability manifests and dependencies |
| `doctor --host HOST --target PROJECT` | Report host and installation state. Changes nothing |
| `compatibility [--host HOST]` | Show recorded compatibility per capability |
| `help` | Show usage |

`HOST` is `claude-code`, `codex` or `kimi-code`.

## Safety

- `install`, `update`, `uninstall` and `recover` only preview unless you pass `--yes`.
- `--version` does not fetch an old release. It fails if the selected capability is not at that version.
- WEAVE does not overwrite files it does not own, or files you have changed.
- The CLI makes no provider calls and changes no global settings or credentials.

## Recovery

If an operation is interrupted, run `recover`, check the plan, then run it again with `--yes`. Recovery data is kept in `.weave/recovery` in the project and in your user state folder. Set `WEAVE_STATE_HOME` to move the latter.

## Notes on `doctor`

`doctor` and the install preview always print `Untested`: they do not test your host. See the [compatibility matrix](../compatibility/matrix.md). For Claude Code, `doctor` looks for a `claude-code` executable, so it can report the host as not installed even when `claude` is.
