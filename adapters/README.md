# Host adapters

WEAVE keeps canonical capabilities host-neutral. The shared generator discovers validated `capability.json` files and produces a separate host tree without editing canonical content.

Initial hosts are Claude Code, Codex, and Kimi Code. All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS arm64, against synthetic scenarios and fake providers on the initial v1.0.0 internal candidate. Claude Code: all 120 declared scenarios passed, one session each (three after a rerun that followed two test-check fixes and one clarified field). Kimi Code: two sessions per capability. Records are held in the external qualification package, not in this repository. Codex, Linux, Windows, live providers, and production use remain Untested. Detecting a CLI or generating files is not compatibility evidence.

```sh
npm --prefix packages/validator run build
node packages/validator/dist/adapters/shared/cli.js --host claude-code --out /tmp/weave-claude
node packages/validator/dist/adapters/shared/cli.js --host codex --out /tmp/weave-codex
node packages/validator/dist/adapters/shared/cli.js --host kimi-code --out /tmp/weave-kimi
```

Skills preserve their complete supporting directories. Workflows use durable sequential artifacts when native orchestration is unavailable. Integrations remain declarative; generators never add credentials or assume MCP tool names. No adapter writes user settings or permissions.

See `docs/architecture/adapter-contract.md` and each adapter directory for exact paths and limitations.
