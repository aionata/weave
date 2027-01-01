# Core capabilities

Core has 24 skills and 3 integrations. See the [compatibility matrix](../compatibility/matrix.md) for tested hosts.

## Git capabilities

| Capability | Responsibility | Notable boundary |
|---|---|---|
| `weave.git.git-pr-diff` | Compute exact merge-base change scope | Excludes unrelated upstream changes |
| `weave.git.git-commit` | Create Conventional Commits with signoff and branch checks | Protected-branch approval and detached-HEAD refusal |
| `weave.git.create-mr` | Create GitHub PRs or GitLab MRs | Provider integrations, approval, and readback |
| `weave.git.fix-mr` | Triage comments, apply verified fixes, inspect readiness | Collect-only path and unresolved-blocker handling |
| `weave.git.organize-commits` | Arrange changes into logical atomic commits | Preserve all user work and signoff |

## Review capabilities

| Capability | Responsibility | Notable boundary |
|---|---|---|
| `weave.review.review-for-regressions` | Independent correctness, regression, security, and API review | No finding without evidence |
| `weave.review.review-your-work` | Self-review and focused improvement of changed code | Fixes require actual validation |

## Testing capabilities

| Capability | Responsibility | Notable boundary |
|---|---|---|
| `weave.testing.clean-changed-files` | Run project-native quality checks on changed regions | Changed-region is not full-project coverage |
| `weave.testing.incremental-development` | Validate one representative change before repeating a pattern | Failure stops rollout |
| `weave.testing.test-output-to-logfile` | Capture complete command output and exact status | No `.gitignore` edit or fabricated success |
| `weave.testing.fix-test-contexts` | Simplify nested test structure without changing behavior | Behavior changes are out of scope |
| `weave.testing.generate-tests` | Add behavioral unit/integration coverage for branch changes | No invented APIs or unexecuted pass claims |
| `weave.testing.tdd-failing-test` | Prove one behavior fails for the intended reason | No production implementation during red |
| `weave.testing.tdd-make-it-pass` | Implement minimum code for the intended red test | Failing test remains unchanged |
| `weave.testing.tdd-refactor` | Review, run quality checks, and refactor while green | Re-run tests and preserve behavior |

## Design capabilities

| Capability | Responsibility | Notable boundary |
|---|---|---|
| `weave.design.design-patterns` | Consult or extend a design-pattern catalog | Simplest design before pattern ceremony |
| `weave.design.find-usage` | Trace definitions, construction, calls, and patterns | Production-only file/line evidence |
| `weave.design.refactor` | Apply justified Fowler refactoring techniques | Behavior-preserving, not feature work |
| `weave.design.review-design-doc` | Review decisions, risks, mitigations, and open questions | Facts, assumptions, and unknowns separated |

## Context and platform capabilities

| Capability | Responsibility | Notable boundary |
|---|---|---|
| `weave.context.context-audit` | Audit instruction/context placement and propose edits | Six context types, sequential fallback, approval before edits |
| `weave.platform.dockerfile-guidelines` | Improve Docker caching, reproducibility, and runtime safety | Non-root runtime, no embedded secrets, no fake builds |

## Quality capabilities

| Capability | Responsibility | Notable boundary |
|---|---|---|
| `weave.quality.python-lint-fix` | Run Ruff auto-fix, format, and final checks | Project-preferred Ruff/uv invocation |
| `weave.quality.snyk-js` | Scan and remediate Node vulnerabilities | Authenticated scan, safe rollback, signed atomic commits |
| `weave.quality.qa-plan` | Produce browser-executable manual QA plans | Browser-only steps and unverified status |

## Integration capabilities

| Capability | Operations | Safety boundary |
|---|---|---|
| `weave.forge.github` | PR create, view, comments, diff | Authenticated CLI, approved writes, readback |
| `weave.forge.gitlab` | MR create, view, comments, diff | Authenticated CLI, approved writes, readback |
| `weave.security.snyk` | Dependency test and authentication status | Missing CLI/auth means no scan occurred |
