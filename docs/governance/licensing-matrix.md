# Licensing matrix

**Release:** v0.1.0  
**Status:** RESOLVED — MIT with `Copyright (c) 2026 WEAVE maintainer`.

| Asset class | Redistribution basis | License treatment | Result |
|---|---|---|---|
| Migrated Core capabilities | Explicit complete-set owner declaration | MIT authorized; source attribution/provenance retained | VERIFIED_OWNED |
| WEAVE-original Core/Forge/Enterprise | Explicit owner declaration | MIT authorized | VERIFIED_OWNED |
| Industry packs | Explicit owner declaration | `license: MIT` in each pack manifest | VERIFIED_OWNED |
| Shared source and documentation | Explicit owner declaration | MIT authorized | VERIFIED_OWNED |
| Generated registry/catalogue/adapters | Cleared inputs and declaration scope | Inherit MIT after root notice is established; preserve notices | CLEARED BY INPUTS |
| npm development dependencies | Actual package license review | Retain package terms if bundled; currently not bundled | VERIFIED_THIRD_PARTY_LICENSE |
| External CLI/MCP/provider tools | Separate user dependencies | Separate vendor terms | OUTSIDE_WEAVE_LICENSE |

## Root licensing decision

The root `LICENSE` contains the MIT License using the maintainer-approved anonymous singular notice `Copyright (c) 2026 WEAVE maintainer`. No personal or organizational identity was inferred.

`THIRD_PARTY_NOTICES.md` is now present. It identifies nine development dependencies and their terms, and requires original notices if future artifacts bundle them.

## Registry and packages

Capability registry entries expose MIT. Generated distributions copy both `LICENSE` and `THIRD_PARTY_NOTICES.md`, and this preservation is covered by adapter tests.

Ownership evidence: `../release/ownership/ownership-declaration.md`.
