# Permission matrix

| Component | Filesystem | Process execution | Network/external writes | Approval and current evidence |
|---|---|---|---|---|
| CLI dry-run and `doctor` | Read-only; target unchanged, including interrupted state | Local generation/version detection | None | Filesystem-hash regression tests; compatibility Untested |
| CLI install/update | Validated target paths; symlink components rejected | Local generation | None | Explicit `--yes`; containment regression tests passed on macOS |
| CLI uninstall | Validated unchanged owned files; traversal rejected | None | None | Explicit `--yes`; containment and crash-recovery tests passed on macOS |
| CLI recovery | Preview restores/deletions; validate the external original transaction, current content, backups and exact temporary paths | None | None | Separate explicit `recover --yes`; invalid journals preserved; see `recovery-threat-model.md` |
| CLI operation lock | One lock per installation under protected user state; no project mutation when a live competitor holds it | Process-liveness check | None | Exclusive creation; validated dead-process cleanup; unknown locks preserved |
| Adapter generator | Validated, contained paths under an empty explicit output tree; exclusive file creation | None at generation time | None | Traversal, symlink, collision and rollback tests; no real host verification |
| Registry generator | Repository/explicit output registry files | Validation code | None | Tested locally |
| Workflow examples | Approved empty output directory | Python and selected local test subprocesses | Mocked or loopback only | Existing artifacts refused; approval files remain pending |
| REST/GraphQL examples | No implicit filesystem writes | Local unit tests | Configured provider when used separately | Only fake transports executed |
| QueueLess/booking examples | Local runtime state only | Local Python server | Loopback HTTP | Synthetic fixtures only |
| Git/forge skills | User repository changes and commits | Git/Bash and declared CLIs | Forge writes only after separate user authorization | No live operation executed |
| Snyk skill | Dependency/lockfile changes when authorized | Package manager/Snyk | Authenticated Snyk when separately configured | No scan or remediation executed |
| Agents/hooks | None shipped in implemented release capabilities | N/A | N/A | Templates only; no support claim |

`approvalRequired` in manifests does not replace host enforcement. Representative Codex execution used a read-only sandbox with user config/rules disabled; representative Kimi execution used a read-only agent limited to Read/Grep/Glob. All other host permissions, MCP access and trust behavior remain untested. User settings and credentials were not modified.
