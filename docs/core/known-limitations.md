# Known limitations

## Testing

- Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS (Apple silicon), with synthetic scenarios. Codex, Linux, Windows and live providers are untested.
- No live GitHub, GitLab, Snyk, browser, deployment or other provider has been tested.
- WEAVE has had no independent, security or legal review, and is not claimed to be production ready.

## Capabilities

- `create-mr` and `fix-mr` need a GitHub or GitLab integration.
- `snyk-js` needs an authenticated Snyk CLI. Without it, no scan happens.
- `python-lint-fix` needs Ruff or uv in your project.
- `qa-plan` writes a manual test plan. It does not run it.
- Without subagents, review runs in the main session and is not independent.
- `dockerfile-guidelines` gives advice. It does not build or run an image.
