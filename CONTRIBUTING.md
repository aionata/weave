# Contributing to WEAVE

Bug reports and ideas are welcome in [GitHub Issues](https://github.com/aionata/weave/issues). Pull requests from outside the maintainer team are not accepted yet.

## Working on WEAVE

```sh
npm --prefix packages/validator ci --ignore-scripts
npm --prefix packages/validator test
```

- Each capability has one source and one stable ID. Core holds shared implementations; Forge and Enterprise build on Core, not on each other.
- Do not edit generated files such as `registry.json` or `catalogs/`. Change the source and regenerate.
- Declare dependencies, credentials, tools and fallbacks.
- Add tests for what you change, including failure cases.
- Mark a capability Verified only after running it on that host. Passing validation is not enough.
- Never commit credentials, customer data or private endpoints.
- Keep the licence and notices of anything you did not write.
- Use Conventional Commits and sign off with `git commit --signoff` to confirm you may share the work.

See the [standards](docs/standards/skill-standard.md), the [architecture overview](docs/architecture/overview.md) and the [licensing policy](docs/governance/ip-and-licensing.md). Please follow the [code of conduct](CODE_OF_CONDUCT.md).
