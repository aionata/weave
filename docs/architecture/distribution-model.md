# Distribution

Canonical capabilities are read-only inputs. Host files are generated from them and can be regenerated at any time.

```mermaid
flowchart LR
    Manifests["Manifests + content"] --> Validate["Validate"]
    Validate --> Registry["registry.json + catalogs"]
    Registry --> Select["Choose capabilities + host"]
    Select --> Resolve["Add dependencies"]
    Resolve --> Preview["Dry run"]
    Preview -->|"--yes"| Install["Write files + lockfile"]
```

## CLI

The [CLI](../cli/commands.md) lists, searches, installs, updates, uninstalls, recovers, validates and diagnoses.

- Install, update, uninstall and recover are dry runs unless you pass `--yes`.
- Updates and uninstall touch only unchanged WEAVE-owned files.
- Unowned collisions, symlinked paths and path escapes are refused.

## Security

- Manifests name credentials and scopes, never secret values.
- Adapters do not change host trust or settings, authenticate you, or call external services.
- External writes such as creating tickets, publishing or deploying need approval in the workflow.

## Adding a host

A new host implements the [adapter contract](adapter-contract.md). Canonical capabilities do not change. Each host has its own [compatibility](../compatibility/matrix.md) record.
