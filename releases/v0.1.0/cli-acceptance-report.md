# CLI acceptance report

**macOS arm64:** PASS for executed scenarios  
**Linux/Windows:** UNTESTED  
**Overall platform qualification:** PARTIAL

- Twelve clean Core/Forge/Enterprise/combined scenarios passed across all three generated host layouts, including dry-run, dependency/version consistency, Unicode paths and full uninstall preservation.
- Modified/unowned files, traversal locks, symlink parents and unsafe recovery journals are rejected.
- Controlled 1.0.0→2.0.0 update installed a new dependency; mismatched pinning retained 1.0.0.
- Real SIGKILL interruption during update and uninstall was recovered by `doctor` with complete file/hash restoration.
- Whole-host uninstall preserves user files. Individual `--id` removal is rejected as unsupported rather than removing too much.
- The full repository suite passes 110 tests.

Evidence is under `evidence/cli/` and `tests/host-execution/cli/`. These results qualify only the tested local CLI lifecycle, not host discovery, Linux/Windows, or production installation.
