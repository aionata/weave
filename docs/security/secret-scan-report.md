# Secret scan report

**Release:** v0.1.0 working tree  
**Commit:** unavailable; WEAVE has no commits  
**Result:** no confirmed secret findings; release gate remains open for complete-package review.

## Scope and evidence

- `git ls-files`: 0 tracked files; Git history scan unavailable because HEAD does not exist.
- Existing WEAVE heuristic scanner: 0 findings.
- Additional local pattern audit: 698 working-tree text files and 95 representative generated adapter text files.
- Generated Claude Code, Codex and Kimi Code bundles were scanned from disposable directories.
- Pattern families: private keys, AWS access keys, GitHub/OpenAI-style/Slack/Google tokens, JWTs, credentialed URIs, and credential assignments.
- Dedicated `gitleaks`, `trufflehog`, and `detect-secrets` tools were unavailable.
- Sanitized machine output: `secret-scan-results.json`.

No match values or credentials were written to the report. There were no exception approvals or confirmed findings requiring rotation.

## Interpretation

The absence of heuristic matches is not proof that the repository is secret-free. No entropy-based/dedicated scanner, complete release archive, installed package, or Git commit history was available for this check. Representative adapter scanning does not cover every possible selected bundle.

## Required follow-up

1. Re-run a dedicated scanner against the frozen release commit and full history once they exist.
2. Scan the exact complete source archive, generated host packages, release evidence, and installation artifacts.
3. Manually review every heuristic match without copying values into reports.
4. Record approved false positives with owner, reason, location and expiry; none are approved here.
5. If a real secret is found, block publication, identify all affected artifacts, and recommend owner-led revocation/rotation.
