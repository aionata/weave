# Capabilities and skills

A capability is a versioned unit with a stable ID and a `capability.json` file. It declares its dependencies, safety boundaries, examples, test scenarios and compatibility. There are four kinds: skill, agent, workflow and integration.

A skill is a `SKILL.md` file with `name` and `description` frontmatter. Scripts and references live beside it and must be declared.

Other capabilities depend on an ID such as `weave.design.find-usage` with a version range. Optional dependencies need a fallback. Cycles are rejected.

Compatibility is recorded per host and adapter version. Passing schema validation does not make a capability Verified.

See [skill development](../skill-development/README.md) and the [adapter contract](../architecture/adapter-contract.md).
