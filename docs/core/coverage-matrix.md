# Core capability coverage matrix

## Status meanings

- **Implemented:** canonical capability exists, validates, and has concrete acceptance scenarios. This does not imply Verified maturity or host compatibility.
- **Partially implemented:** useful behavior exists, but runtime evidence or integrations remain incomplete.
- **Missing:** no canonical Core capability exists.

| Taxonomy area | Implemented | Partially implemented | Missing or separate |
|---|---|---|---|
| Core Engineering | Git, TDD, software design, reviews, test generation, changed-file checks, context audit, registry and validator | Installed-host verification and additional scenario runners | No external source backlog |
| Software Development | Refactoring, usage discovery, Ruff, Snyk, QA planning, incremental development, log handling | Live provider behavior | Full-stack implementation belongs to Forge |
| Product Engineering | Shared design/testing primitives | None claimed as complete product delivery | Product workflows belong to Forge |
| Domain Solutions Engineering | Shared review/design/testing primitives | None claimed as complete Enterprise delivery | Discovery, POC and evaluation belong to Enterprise |
| AI Engineering | Shared evaluation/testing primitives | Host execution | LLM/RAG implementation belongs to Forge; agentic design belongs to Enterprise |
| Platform Engineering | Dockerfile guidance and GitHub/GitLab/Snyk contracts | Live provider verification | Generic connectors belong to Enterprise |
| Security | Safe Git/approval/readback behavior and redaction guidance | Comprehensive platform readiness | No organization-specific readiness suite |
| Documentation | Design-document review and design-pattern catalog | Host-verified instructions | Product/client handover belongs to Forge |
| Industry Solution Packs | Shared capability contracts | None in Core | Domain packs are separate knowledge assets |

## Duplicate and overlap assessment

- Templates are format examples, not duplicate production capabilities.
- `tdd-refactor` owns the TDD review/refactor phase; `refactor` owns technique selection.
- `review-your-work` is author self-review; `review-for-regressions` is independent review.
- `generate-tests` adds behavioral coverage; TDD skills own the persistent loop.
- `clean-changed-files` runs project checks; `python-lint-fix` owns Ruff remediation.
- `create-mr` creates reviews; `fix-mr` triages feedback and readiness.

Shared dependencies reference capabilities by stable ID rather than copying procedures. Optional stateful runtimes, if ever admitted, remain isolated provider-neutral packages rather than Core skills.
