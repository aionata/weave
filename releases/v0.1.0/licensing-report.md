# Licensing and ownership report

**Ownership gate:** PASS  
**Public asset set gate:** PASS  
**Root licensing and attribution gate:** PASS

The maintainer explicitly declared ownership of the complete WEAVE v0.1.0 candidate asset set, authorized MIT distribution of the approved first-party set, and confirmed no knowingly unapproved employer or customer material. The declaration covers migrated, original, shared and generated assets. It is direct owner evidence, not independent legal verification.

The approved set contains **673 first-party files**, with zero ownership-quarantined files. Explicit planning, audit and cache exclusions remain outside the release.

The root `LICENSE` contains the MIT License with the maintainer-approved notice:

> Copyright (c) 2026 WEAVE maintainer

`THIRD_PARTY_NOTICES.md` records nine non-bundled development dependencies and their terms. All nine have status `VERIFIED_THIRD_PARTY_LICENSE`; original notices must be retained if bundled later. Registry capability entries now expose MIT, and generated adapters copy both root notices with regression coverage.

Evidence:

- `docs/release/ownership/ownership-declaration.md`
- `asset-inventory.json` and `.md`
- `source-provenance.md`
- `redistribution-review.md`
- `human-review-register.md`
- `public-asset-set.json` and approval document
- `docs/governance/licensing-matrix.md`
- `LICENSE` and `THIRD_PARTY_NOTICES.md`

The final inventory and notices must still be rebound to the eventual frozen commit. No ownership/licensing blocker remains in Track A.
