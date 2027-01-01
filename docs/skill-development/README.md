# Skill development

Start from the closest template under `templates/skill/`.

1. Define the user, trigger, exclusions, inputs, outputs and non-goals.
2. Write a failing acceptance test before any executable logic.
3. Create `capability.json` and `SKILL.md`. Frontmatter `name` and `description` must match the manifest.
4. Include all twelve required sections in order. Declare references, examples, scripts, tools, integrations and dependencies.
5. Use synthetic data. Test missing dependencies, unsafe input, failures and overwrite protection.
6. Record provenance and redistribution status. Keep compatibility `Untested` until you have run it in the host.
7. Validate and regenerate the registry:

```sh
npm --prefix packages/validator test
npm --prefix packages/validator run build
node packages/validator/dist/packages/registry/src/cli.js
```

Depend on Core capabilities by ID instead of copying them. Host syntax belongs in adapters. A skill must preserve the user's work and stop rather than invent execution or external results.

See [capability concepts](../concepts/capabilities.md), the [skill standard](../standards/skill-standard.md) and [contributing](../../CONTRIBUTING.md).
