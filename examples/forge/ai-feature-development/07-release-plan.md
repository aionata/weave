# Release plan

- Keep the deterministic provider and synthetic dataset as the acceptance fixture.
- Add real providers only behind a separately approved integration contract and evaluation suite.
- Rollback: disable new answers, restore the previous deterministic artifact, and verify expected cases.

No production provider integration, model deployment, or external launch is executed.
