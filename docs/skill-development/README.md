# Skill development

Start from the closest template under `templates/skill/`; do not copy an existing capability merely to change its name.

1. Define the user, trigger, exclusions, inputs, outputs, and non-goals.
2. Write a representative failing acceptance test before executable logic.
3. Create `capability.json` and `SKILL.md`, keeping frontmatter name and description exact.
4. Include all twelve required sections in schema order. Declare references, examples, scripts, tools, integrations, and dependencies.
5. Use synthetic fixtures and test unavailable dependencies, unsafe input, failures, and overwrite protection.
6. Record provenance and redistribution status. Keep compatibility Untested without host evidence.
7. Validate and regenerate the registry:

```sh
npm --prefix packages/validator test
npm --prefix packages/validator run build
node packages/validator/dist/packages/registry/src/cli.js
```

Use Core implementations by stable ID rather than duplicating them. Industry knowledge belongs in packs; host syntax belongs in adapters. A skill must preserve user work and stop rather than fabricating execution or external results.

See [capability concepts](../concepts/capabilities.md), [the skill standard](../standards/skill-standard.md), and [contribution requirements](../governance/review-checklist.md).
