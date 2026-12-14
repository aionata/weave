# Forge flagship demonstration: QueueLess

**Task:** WEAVE Task 4.5 — Forge flagship demonstration  
**Date:** 2026-12-12  
**Status:** Demo executed successfully; not production delivered

## Product

QueueLess is a small appointment-booking product for a coordinator and clients. It demonstrates brief analysis, requirements, architecture, implementation, testing, security checks, deployment preparation, and handover without external services or customer data.

## Reproduce

```bash
python3 examples/forge/queueless/scripts/run-demo.py --out /tmp/queueless-demo
```

The runner starts the API on an ephemeral port, makes real HTTP calls, checks security/deployment boundaries, and writes `execution.json`. It refuses to overwrite an existing report.

The committed demonstration output is `examples/forge/queueless/execution.json`.

## Artifacts

- `brief.md` — synthetic client brief and open questions.
- `prd.md` — user goals and acceptance criteria.
- `architecture.md` — monolith, API/data design, alternatives, and open decisions.
- `app.py` — working standard-library HTTP/SQLite implementation.
- `Dockerfile` — pinned Python minor image and non-root user.
- `deployment-plan.md` — artifact, volume, verification, and rollback plan.
- `security-review.md` — verified boundaries and unperformed production checks.
- `handover.md` — included assets, pending decisions, and acceptance boundary.
- `execution.json` — actual commands/checks, invoked capabilities, compatibility, and pending approval.
- `README.md` — setup and reproduction instructions.

## Actual execution

The demo executed **10 checks**, all passing:

1. Health endpoint.
2. Authenticated slot creation.
3. Booking and background-job creation.
4. Idempotent retry returning the original booking.
5. Booking conflict prevention.
6. Unauthenticated write rejection.
7. Booking/job readback.
8. Browser landing page.
9. Dockerfile pinned/non-root checks.
10. No external writes.

The implementation executed locally. Deployment did not execute, external writes did not occur, and no customer outcome is claimed.

## Capabilities invoked

| Capability | Evidence |
|---|---|
| `weave.discovery.client-brief-analysis` | `brief.md` |
| `weave.discovery.scope-estimation` | `prd.md` |
| `weave.delivery.delivery-planning` | `deployment-plan.md` |
| `weave.requirements.product-requirements` | `prd.md` |
| `weave.fullstack.application-architecture` | `architecture.md` |
| `weave.fullstack.backend-reliability` | `app.py` |
| `weave.testing.tdd-failing-test` | `tests/forge/flagship-demo.test.ts` |
| `weave.testing.tdd-make-it-pass` | `app.py` |
| `weave.testing.tdd-refactor` | execution checks |
| `weave.review.review-for-regressions` | `security-review.md` |
| `weave.quality.qa-plan` | browser-landing-page check |
| `weave.platform.dockerfile-guidelines` | `Dockerfile` |
| `weave.delivery.client-handover` | `handover.md` |

The complete repository suite reports **52 passing tests** after the demo implementation.

## Human decisions still required

- Production host.
- Production authentication.
- Timezone and cancellation policy.
- Notification delivery.
- Data migration.
- Expected volume and operational ownership.
- Final client acceptance.

Silence and the demo result are not approval.

## Not performed or simulated

- No Docker image build or production deployment.
- No live GitHub/GitLab publication.
- No live vulnerability scan or penetration test.
- No real notification delivery or customer data.
- No installed-host verification on Claude Code, Codex, or Kimi Code.

The demonstration is reproducible evidence of WEAVE's current Forge capabilities, not proof of production readiness.
