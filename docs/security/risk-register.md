# Security risk register

| ID | Severity | Status | Risk | Required action | Release effect |
|---|---|---|---|---|---|
| SEC-CLI-001 | High | REMEDIATED | Crafted/corrupt lock could delete outside target | Path/schema validation and regression tests passed | CLOSED ON TESTED macOS |
| SEC-CLI-002 | High | REMEDIATED | Parent symlink could redirect install/update writes | Symlink rejection and containment tests passed | CLOSED ON TESTED macOS |
| SEC-CLI-003 | Medium | REMEDIATED | Update left stale unmanaged skills | Transactional reconciliation tests passed | CLOSED ON TESTED macOS |
| SEC-LIFE-004 | High | REMEDIATED | Interrupted update/uninstall could lose managed state | Durable journal; real SIGKILL recovery tests passed | CLOSED ON TESTED macOS |
| SEC-CLI-009 | High | REMEDIATED | Individual `--id` uninstall was ignored and removed whole host | Unsupported request now rejected before writes | CLOSED |
| SEC-REPORT-005 | High | BLOCKED_NO_REPORTING_REPOSITORY | No repository or verified private vulnerability destination exists | Create repository, enable private advisories, test delivery and maintainer access | BLOCKS RELEASE |
| SEC-SCAN-006 | Informational | OPEN LIMITATION | No dedicated scanner/history/full archive evidence | Scan frozen commit/history and exact packages | REQUIRED EVIDENCE |
| SEC-HOST-007 | Informational | PARTIAL EVIDENCE | Codex and Kimi find-usage passed; Claude and all remaining capabilities remain unverified | Independent review plus remaining host scenarios | BLOCKS CLAIMED FULL SUPPORT |
| SEC-SUPPLY-008 | Informational | REVIEWED WITH LIMITS | Dependency advisory state changes | Repeat lock/audit/build checks at freeze | MONITOR |
| SEC-PLATFORM-010 | Medium | UNTESTED | Linux/Windows lifecycle behavior unverified | Execute platform matrix or exclude platforms | BLOCKS CROSS-PLATFORM CLAIMS |

No Critical finding is established. No High code-execution/data-loss finding remains open in the tested macOS lifecycle. The missing reporting destination still blocks release, and untested platforms/hosts cannot be advertised as verified.
