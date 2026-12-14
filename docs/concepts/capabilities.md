# Capabilities and skills

A capability is a versioned unit with a stable ID, `capability.json`, declared dependencies, safety boundaries, examples, validation scenarios, provenance, and compatibility states. Kinds are skill, agent, workflow, and integration.

A skill uses `SKILL.md` with YAML `name` and `description` frontmatter. Its twelve sections define purpose, scope, trigger, inputs, procedure, decision logic, outputs, dependencies, error handling, safety, examples, and validation. Supporting scripts and references live beside it and must be declared.

Stable IDs such as `weave.design.find-usage` are dependency contracts. Dependents specify semantic-version ranges. Required dependencies must be present; optional dependencies need explicit fallbacks. Capability cycles are rejected.

Maturity is separate from compatibility. Draft describes review maturity; Verified compatibility requires actual execution evidence for a specific host and adapter version. Manifest generation or schema validation alone never upgrades either state.

See [skill development](../skill-development/README.md) and the [adapter contract](../architecture/adapter-contract.md).
