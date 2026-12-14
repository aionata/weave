# Plugin development

Develop canonical capabilities first, then generate host bundles. Do not create independent Claude, Codex, and Kimi copies.

1. Select or create validated capabilities with stable IDs and semantic versions.
2. Declare required and optional dependencies, integrations, tools, host requirements, and fallbacks.
3. Build the registry and generate an empty target:

```sh
npm --prefix packages/validator run build
node packages/validator/dist/adapters/shared/cli.js --host claude-code --out /tmp/weave-plugin --id weave.design.find-usage
python3 scripts/release/validate-generated.py
```

4. Inspect `weave-generation.json` for included versions, files, and fallbacks. Review native manifests and never add credentials or broad permissions.
5. Test installation, update, removal, collisions, and modified-file handling with the CLI. Run real host scenarios separately before recording compatibility evidence.

Plugin manifests contain distribution metadata only. Capability validation remains authoritative. The current generator supports the three initial hosts; adding another host requires a contract change, tests, documentation, and maintainer review.

See [plugins concept](../concepts/plugins.md), [adapter contract](../architecture/adapter-contract.md), and [contribution checklist](../governance/review-checklist.md).
