# Host adapters

Adapters turn capabilities into the file layout of Claude Code, Codex or Kimi Code. Most people should use the [CLI](../docs/cli/commands.md). To generate a full host tree yourself, from the WEAVE folder:

```sh
node packages/validator/dist/adapters/shared/cli.js --host claude-code --out /tmp/weave-claude
node packages/validator/dist/adapters/shared/cli.js --host codex --out /tmp/weave-codex
node packages/validator/dist/adapters/shared/cli.js --host kimi-code --out /tmp/weave-kimi
```

In a source checkout, [build first](../docs/getting-started/installation.md).

Adapters add no credentials, user settings or permissions. See each adapter folder, the [adapter contract](../docs/architecture/adapter-contract.md) and the [compatibility matrix](../docs/compatibility/matrix.md).
