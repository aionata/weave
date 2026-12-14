# Human ownership review register

**Status:** OWNERSHIP AND LICENSING CLEARED; frozen commit remains open.

| ID | Asset group | Resolution evidence | Status |
|---|---|---|---|
| HR-001 | 24 migrated skills and 3 derived integrations | Explicit complete-set owner declaration | VERIFIED_OWNED |
| HR-002 | 46 WEAVE-original capabilities | Explicit complete-set owner declaration | VERIFIED_OWNED |
| HR-003 | Six industry packs | Explicit complete-set owner declaration | VERIFIED_OWNED |
| HR-004 | Shared tooling, schemas, scripts, tests, examples and docs | Explicit complete-set owner declaration | VERIFIED_OWNED |
| HR-005 | Nine npm development dependencies | Inspected package license metadata/files in dependency audit | VERIFIED_THIRD_PARTY_LICENSE |
| HR-006 | Generated registries, catalogues, examples and release evidence | Cleared inputs plus explicit declaration covering generated outputs | VERIFIED_OWNED / INHERITED |
| HR-007 | Root MIT license | Maintainer explicitly approved `Copyright (c) 2026 WEAVE maintainer`; `LICENSE` created | RESOLVED — MIT |
| HR-008 | Third-party notices | No bundled third-party source; dependency obligations documented | RESOLVED — THIRD_PARTY_NOTICES.md |
| HR-009 | Release asset set | 673 first-party assets approved by owner declaration, including root license and notices | APPROVED_FIRST_PARTY_ASSET_SET |
| HR-010 | Frozen release identity | WEAVE repository still has no commits | BLOCKED_UNTIL_FINAL_FREEZE |

## Evidence boundary

`ownership-declaration.md` records the maintainer's verbatim statement. This is direct owner authorization and is sufficient to close the repository's human ownership queue. It is not represented as independent legal verification.

## Remaining action

Freeze the release commit only after the remaining Track A security, host and platform gates are resolved. No ownership or licensing item remains open.
