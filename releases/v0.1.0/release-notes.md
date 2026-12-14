# WEAVE v0.1.0 candidate notes

This is a maintainer-review candidate. Neither controlled internal distribution nor public release is currently authorized by this record.

## Implemented scope

- 24 migrated Core skills and three Core integrations with canonical schemas and validation.
- 12 Forge skills and three synthetic product/delivery workflows.
- 21 Enterprise skills, three integrations, and seven workflows spanning discovery through transition.
- Six industry knowledge packs with synthetic evaluation cases and regulatory review gates.
- Claude Code, Codex, and Kimi Code generation adapters; TypeScript CLI with dry-run, pinning, update, removal, and ownership protection.
- Deterministic registry/catalogues, documentation, CI validation, security/license checks, and community templates.

## Validation

Current Gate A validation uses `releases/v0.1.0/evidence/gate-a-current.json`: 2 recorded validation run(s), latest result 247/247 tests passed; all recorded runs passed. Command: `npm --prefix packages/validator test`.

Historical execution records are retained separately and are not rewritten as current results. The static release manifest distinguishes 92 source inputs from the packaged candidate file count and points to the current execution record instead of embedding an unverified test total.

Exact toolchain: Node.js 20.19.4, npm 10.8.2, Python 3.14.7, TypeScript 5.9.3.

Candidate SHA-256: `457f591368cf51b2a30eaaa4072098a7186ed5aad3c81a99ee4642b3da9a3459`; 638 packaged files. Source identity: `PENDING_HUMAN_AUTHORIZED_SOURCE_FREEZE`. Integrity evidence is not artifact authenticity or proof of origin.

## Known limitations

- Public ownership and MIT licensing are approved. Private security reporting and real host execution remain incomplete.
- All host compatibility is Untested; detected CLIs do not prove skill execution.
- P1/P2 migration backlog and additional Forge/Enterprise proposals remain unimplemented.
- Production readiness is not claimed. Organization-specific operational suites and readiness checks are excluded.
- Synthetic ROI/TCO inputs are estimates, not customer outcomes.

## Recommendation

NO-GO for public release. Gate A distribution remains subject to `gate-a/README.md` and a signed scoped internal approval.
