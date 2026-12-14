# Host adapters

WEAVE keeps canonical capabilities host-neutral. The shared generator discovers validated `capability.json` files and produces a separate host tree without editing canonical content.

Initial hosts are Claude Code, Codex, and Kimi Code. Canonical compatibility remains **Untested overall** pending independent review. Representative `find-usage` execution has passed on Codex 0.177.3 with adapter 0.1.1 and Kimi Code 2.10.0 with adapter 0.1.0; all broader host scopes remain unverified. Detecting a CLI or generating files is not compatibility evidence.

```sh
npm --prefix packages/validator run build
node packages/validator/dist/adapters/shared/cli.js --host claude-code --out /tmp/weave-claude
node packages/validator/dist/adapters/shared/cli.js --host codex --out /tmp/weave-codex
node packages/validator/dist/adapters/shared/cli.js --host kimi-code --out /tmp/weave-kimi
```

Skills preserve their complete supporting directories. Workflows use durable sequential artifacts when native orchestration is unavailable. Integrations remain declarative; generators never add credentials or assume MCP tool names. No adapter writes user settings or permissions.

See `docs/architecture/adapter-contract.md` and each adapter directory for exact paths and limitations.
