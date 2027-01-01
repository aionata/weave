# Capability model

A capability is a versioned unit with a stable ID and one manifest, `capability.json`.

| Kind | Purpose |
|---|---|
| `skill` | A focused procedure with inputs, decisions, outputs, safety rules and validation |
| `agent` | A specialist role with allowed tools, expected outputs, constraints and escalation |
| `workflow` | An ordered set of capabilities and approval gates, with failure handling and recovery |
| `integration` | An external provider's operations, authentication, permissions and failure modes |

Field definitions are in `schemas/`. Writing rules are in the standards for [skills](../standards/skill-standard.md), [agents](../standards/agent-standard.md), [workflows](../standards/workflow-standard.md) and [integrations](../standards/integration-standard.md).

## IDs

- Official: `weave.<domain>.<name>`
- Community: `<publisher>.<domain>.<name>`

IDs do not encode the edition, so a capability can change edition and keep its ID. `edition` and `version` are separate manifest fields. Host command names are generated aliases.

## Dependencies

A manifest declares other capabilities (with version ranges), local tools, and integrations with their operations and credential names. It also declares host features it needs.

- Required dependencies are added automatically. A missing one is an error.
- A missing optional capability needs a declared fallback.
- Dependency cycles are errors.
- A scan, test, API call or deployment that could not run is reported as unavailable, never as successful.

## Workflows

A workflow stage points to a capability ID and version range, or asks a human for approval. It does not copy the capability's content. Sequential execution in the main session is the baseline. Parallel agents or hooks must not change approval or safety behavior.

Use an agent only when it needs isolated context, narrower permissions, parallel work or a separate review. Otherwise write a skill.

## Versioning

Capabilities and adapters are versioned separately with semantic versioning. The install lockfile records exact capability versions.

## Maturity and compatibility

These are separate.

- **Maturity:** `Draft`, `Reviewed`, `Validated`, `Verified`. See [quality and maturity](../standards/skill-quality.md).
- **Host compatibility:** `Verified`, `Partial`, `Unsupported`, `Untested`, per host and version.

A valid manifest alone never makes a capability `Verified`.
