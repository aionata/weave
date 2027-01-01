# Adapter contract

An adapter takes a repository root, a target host, an empty output directory and optional capability IDs. With no IDs it generates all skills. It adds required dependencies, validates everything selected and checks every source and destination before writing. It writes a report, `weave-generation.json`, listing files, capability versions, fallbacks and compatibility.

## Safety

- Destinations must be relative and stay inside the output directory. Traversal, absolute paths, symlinks and collisions are rejected.
- Existing path ancestors are checked too. Broken or cyclic links fail. The only exceptions are the macOS `/var` and `/tmp` aliases.
- Files are created exclusively. A failed run removes only the files it created.
- Linked content must resolve inside its capability and is written as a regular file.
- `SKILL.md`, scripts, references and examples are copied byte for byte.
- User settings, trust state, MCP credentials and global permissions are never modified.

These checks cannot stop another process running as the same user from changing paths while the adapter runs.

## Host mapping

| Feature | Claude Code | Codex | Kimi Code |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` | `.agents/skills/<name>/SKILL.md` with `.codex-plugin/plugin.json` | `.kimi-code/skills/<name>/SKILL.md` |
| Agents | `agents/` | Manual sequential fallback | `.kimi-code/agents/` |
| Hooks | None generated | Manual fallback | None generated; user configuration only |
| Commands | Skills are invocable | Skill invocation | `/skill:<name>` |
| Workflows | `weave/workflows/`, run sequentially | Same | Same |
| Integrations | `weave/integrations/` contracts; you configure the provider | Same | Same |
| Permissions | Controlled by you and the host | Same | Same |

Kimi paths follow its [skills](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html), [agents](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html) and [hooks](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/hooks.html) documentation.

## Compatibility states

- **Verified:** scenarios passed in the real host on recorded host and adapter versions.
- **Partial:** some scenarios passed and the limitations are recorded.
- **Unsupported:** the host lacks a required feature and there is no equivalent fallback.
- **Untested:** no real host execution.

Generating files or validating schemas does not change a state. See the [compatibility matrix](../compatibility/matrix.md).
