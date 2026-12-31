# Claude Code adapter

Generates `skills/`, `.claude-plugin/plugin.json`, and sequential workflow artifacts. Canonical agents, if selected, are copied to `agents/`; no current P0 capability adds hooks. No permissions, MCP credentials, or user settings are changed.

Detected CLI: **2.1.308**. Compatibility is **Verified** on macOS arm64: all 120 declared scenarios passed in headless Claude Code sessions, one each, with synthetic fixtures and only project settings loaded. `--help` and generation tests are not execution evidence.
