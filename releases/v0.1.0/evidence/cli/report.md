# CLI installation and lifecycle acceptance

**Platform executed:** macOS 26.5.2 arm64, Node.js 20.19.4  
**Source commit:** unavailable at original execution  
**Overall:** macOS lifecycle scenarios passed; cross-platform gate remains PARTIAL.

## 8.6.1 Clean installation

Twelve disposable scenarios passed: Core, Forge, Enterprise and combined installations for Claude Code, Codex and Kimi Code. Tests covered dry-run, confirmed installation, required capability resolution, registry version consistency, Unicode/space paths, 72-capability multi-edition installs and uninstall preservation. Evidence: `results.json`.

## 8.6.2 Modified and unowned protection

Regression tests prove unowned collisions, user modifications, traversal lock paths, parent symlinks and unsafe recovery journals are rejected without deleting or overwriting user content. Missing locks and conflicting files fail explicitly. Whole-install operations require `--yes`.

## 8.6.3 Update and rollback

A controlled 1.0.0→2.0.0 package update preserved pin behavior, installed a new required dependency and updated content. A mismatched pin failed while retaining 1.0.0. Evidence: `update-results.json`.

A real SIGKILL was delivered after the update journal became active. The partial state differed from the original; `doctor` restored all seven original files and hashes, removed the journal and reported recovery. Evidence: `interruption-results.json`.

## 8.6.4 Uninstall and cleanup

Whole-host uninstall removes unchanged managed files and preserves user files. Individual `--id` uninstall is explicitly rejected as unsupported rather than silently removing the whole installation. Shared dependencies therefore remain until a reviewed whole-host removal. A real SIGKILL during uninstall was followed by complete file/hash recovery and user-file preservation. Evidence: `uninstall-interruption-results.json` and automated lifecycle tests.

## 8.6.5 Platforms

- macOS arm64: executed and passed.
- Linux: Untested.
- Windows: Untested, including path separators, symlinks, permissions, line endings and executable behavior.

No unresolved data-loss defect remains in the executed macOS scenarios. This does not qualify Linux or Windows, real host discovery, or production installation. The complete repository suite passes 110 tests.
