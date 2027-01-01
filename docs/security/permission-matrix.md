# Permission matrix

What each component reads, writes, runs and contacts.

| Component | Filesystem | Processes | Network and external writes | Approval |
|---|---|---|---|---|
| CLI dry runs and `doctor` | Read-only | Local generation and host version detection | None | None needed |
| CLI install and update | Validated target paths; symlinks rejected | Local generation | None | `--yes` |
| CLI uninstall | Unchanged WEAVE-owned files only | None | None | `--yes` |
| CLI recover | Validates the protected transaction, current content, backups and temporary paths first; invalid journals are preserved | None | None | `recover --yes` |
| CLI operation lock | One lock per installation in protected user state | Process liveness check | None | Automatic; unknown locks are preserved |
| Adapter generator | Writes only inside an empty output directory | None | None | Explicit output path |
| Registry generator | Registry and catalog files | Validation | None | Explicit run |
| Workflow example runners | Empty output directory; existing artifacts are refused | Python and local tests | Mocked or loopback only | Approvals are left pending for you |
| REST and GraphQL examples | No implicit writes | Local tests | Only the provider you configure | Your configuration |
| Git and forge skills | Your repository, including commits | Git, Bash and declared CLIs | Forge writes only with separate authorization | Per action |
| Snyk skill | Dependency and lockfile changes when authorized | Package manager and Snyk | Snyk, when you authenticate it | Per action |

No agents or hooks are shipped.

`approvalRequired` in a manifest does not replace your host's permission controls.
