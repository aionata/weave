# WEAVE product identity and naming map

**WEAVE by Aionata Labs**  
**Category:** Engineering Capability Platform / Open Engineering Ecosystem  
**Positioning:** Build engineering capabilities once. Reuse them across AI coding assistants.  
**Tagline:** Build once. Weave together. Reuse everywhere.  
**Philosophy:** Create, Preserve, Transform.

## Naming map

| Surface | Previous | Canonical WEAVE name | Compatibility decision |
|---|---|---|---|
| Product | AET / Agent Engineering Toolkit | WEAVE | Pre-release rename; old name retained only as historical context |
| Parent endorsement | None | by Aionata Labs | Presentation only; no ownership or compatibility implication |
| Repository directory | `AET` | `weave` | Local directory rename; no GitHub remote currently exists |
| Validator package | `@aet/validator` | `weave-validator` | Private package; no availability or publication claim |
| CLI package | `@aet/cli` | `weave-cli` | Private package; no availability or publication claim |
| CLI executable | `aet` | `weave` | No alias because no released consumer exists |
| Capability IDs | `aet.<area>.<name>` | `weave.<area>.<name>` | Intentional pre-release identifier migration |
| Industry pack IDs | `aet.industry.<pack>` | `weave.industry.<pack>` | Intentional pre-release identifier migration |
| Schema versions | `aet.<kind>/v1` | `weave.<kind>/v1` | Validators accept only the new canonical versions |
| Schema URIs | `https://aet.dev/schemas/...` | `urn:weave:schema:<kind>:v1` | Avoids claiming an unverified domain |
| Provenance origin | `AET-original` | `WEAVE-original` | Metadata migration |
| Install state | `.aet/` | `.weave/` | No installed legacy consumers; no migration shim |
| Adapter report | `aet-generation.json` | `weave-generation.json` | Generated output migration |
| Generated support paths | `aet/workflows`, `aet/integrations` | `weave/workflows`, `weave/integrations` | Regenerated from canonical sources |
| Host skill namespace | `aet:<skill>` | `weave:<skill>` | Existing AET host logs are historical evidence only |
| Temporary names | `aet-*` | `weave-*` | Internal implementation cleanup |
| Copyright notice | AET maintainer | WEAVE maintainer | Product-role rename; no assignment to Aionata Labs is implied |

## Architecture names

- **WEAVE Core:** existing reusable skills, standards, integration contracts and shared implementation capabilities.
- **WEAVE Forge:** existing product/consulting engineering, authoring, validation, packaging and delivery workflows. Forge does not acquire modules that do not exist.
- **WEAVE Enterprise:** existing enterprise discovery, governance, industry packs, evaluation, integrations and production-transition capabilities. No deployment support is inferred.

## Compatibility policy

AET had no commits, release tag, Git remote, published packages, or known external consumers. This is therefore a clean pre-release rename with **no compatibility aliases**. The change is breaking only for disposable qualification workspaces created before the rename; regenerate them from canonical WEAVE sources.

Representative Codex/Kimi execution originally occurred under the AET name and remains preserved as historical evidence. Equivalent current WEAVE smoke scenarios have also passed, but canonical compatibility remains Untested pending independent review and a frozen WEAVE commit.

## Presentation and assets

The visual direction is dark-first navy/charcoal with electric cyan, muted violet, and teal/mint accents, using precise interconnected paths, nodes and grids. No logo or social-preview assets currently exist. They remain outstanding manual design work; no placeholders are generated.

## Repository operations

The canonical GitHub repository name is `weave`. No remote is configured, so no GitHub rename has occurred. After creating/renaming the remote, maintainers must set the repository name and update its URL, description, private vulnerability reporting, social preview and package publishing settings explicitly.
