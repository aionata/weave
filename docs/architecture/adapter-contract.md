# Adapter contract

## Inputs and outputs

An adapter accepts a repository root, target host, empty output directory, and optional stable capability IDs. It discovers canonical manifests, resolves required capabilities, validates every selected manifest and dependency, and preflights every source and destination before writing. Its report lists generated files, skipped capabilities, fallbacks, canonical versions, and Untested compatibility.

Every destination is independently checked for traversal, absolute paths, output containment, existing symlinks, and collisions. Every existing absolute-path ancestor is inspected, including ancestors above existing nested directories; broken and cyclic links fail closed. The only exceptions are the documented fixed macOS system aliases. Files are created exclusively; failed generation removes only files created by that generation attempt. Same-user TOCTOU limitations are recorded in `docs/security/recovery-threat-model.md`. Canonical `SKILL.md`, scripts, references, and examples remain byte-for-byte unchanged. Internal links must resolve inside their capability and are materialized as regular generated files. Native manifests are derived data and may be regenerated. User settings, trust state, MCP credentials, and global permissions are never modified.

## Capability matrix

| Feature | Claude Code | Codex | Kimi Code |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` | `.agents/skills/<name>/SKILL.md` with `.codex-plugin/plugin.json` | `.kimi-code/skills/<name>/SKILL.md` |
| Agents | `agents/` when canonical agents are selected | Manual sequential fallback for this adapter version | `.kimi-code/agents/` |
| Hooks | Explicit generated hook config only; none in current scope | Manual fallback; no trust changes | User-approved TOML snippet only; no settings writes |
| Commands | Skills are invocable; no duplicate command files | Skill invocation | `/skill:<name>` |
| MCP | Declared integration contract only | Declared integration contract only | Declared integration contract only |
| Permissions | Host/user controlled | Host/user controlled | Host/user controlled |
| Orchestration | Sequential workflow artifacts | Sequential workflow artifacts | Sequential workflow artifacts |
| Context | Canonical content plus generated report | Canonical content plus generated report | Canonical content plus generated report |

Kimi paths and invocation follow the official [skills documentation](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html) and [agents documentation](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html). Kimi hooks live only in user configuration or local plugins according to the [hooks documentation](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/hooks.html), so the adapter does not install them into projects automatically.

## Compatibility states

- **Verified:** successful real host execution on explicit host and adapter versions with evidence.
- **Partial:** some declared scenarios executed successfully and limitations are recorded.
- **Unsupported:** required host capability is unavailable and no equivalent fallback exists.
- **Untested:** no real host execution evidence.

Structural generation, CLI help, schema validation, and provider-free smoke fixtures do not establish Verified or Partial status. All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS arm64, against synthetic scenarios and fake providers on the initial v1.0.0 internal candidate. Claude Code: all 120 declared scenarios passed, one session each (three after a rerun that followed two test-check fixes and one clarified field). Kimi Code: two sessions per capability. Records are held in the external qualification package, not in this repository. Codex, Linux, Windows, live providers, and production use remain Untested.
