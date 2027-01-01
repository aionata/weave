# Plugin development

Write canonical capabilities first, then generate host bundles. Do not keep separate copies per host.

1. Pick or create capabilities and declare their dependencies, integrations, tools, host requirements and fallbacks.
2. Build and generate into an empty directory. Repeat `--id` for more capabilities; `--host` is `claude-code`, `codex` or `kimi-code`.

```sh
npm --prefix packages/validator run build
node packages/validator/dist/adapters/shared/cli.js --host claude-code --out /tmp/weave-plugin --id weave.design.find-usage
```

3. Check `weave-generation.json` for versions, files and fallbacks. Never add credentials or broad permissions to the native manifests.
4. Test install, update, uninstall, collisions and modified files with the [CLI](../cli/commands.md).
5. Run scenarios in the real host before recording compatibility.

To check adapter output for all three hosts, run `python3 scripts/release/validate-generated.py`.

Adding a host needs a contract change, tests and documentation.

See [plugin concepts](../concepts/plugins.md), the [adapter contract](../architecture/adapter-contract.md) and [contributing](../../CONTRIBUTING.md).
