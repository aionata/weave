# Core, Forge and Enterprise

A capability's edition follows its main user and job, not how many others use it. Each capability exists once. If Forge and Enterprise need the same implementation, it belongs in Core.

| Edition | For | Contains |
|---|---|---|
| **Core** | All engineers | Git, review, testing, software design, repository understanding, shared integrations and standards |
| **Forge** | Product engineers, full-stack developers, founders, consultants | Product discovery, requirements, MVP and full-stack delivery, client delivery |
| **Enterprise** | Solution engineers, architects, enterprise consultants | Enterprise discovery, solution architecture, agentic solution evaluation, POCs, connectors, presales, production transition |

## Reuse

- **Reference:** a Forge or Enterprise workflow names a Core capability ID and version range.
- **Extend:** an edition capability adds domain inputs, rules or gates and declares the Core dependency instead of copying it.
- **Promote:** move a capability to Core when several editions need the same implementation and it makes no edition-specific assumptions. Keep the ID.
- **Split:** split a capability only when its parts have different triggers, inputs, outputs or safety behavior.

A workflow belongs to the edition that owns its main outcome. It may use Core capabilities but not the other edition's.

A change to Core should be checked against Forge and Enterprise. A change to Forge or Enterprise should not require changes to Core.
