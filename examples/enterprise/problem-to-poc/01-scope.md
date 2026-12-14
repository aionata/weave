# POC scope and exclusions

## Problem

A support team needs a quick summary of synthetic order statuses to evaluate whether a shared delivery dashboard is worth building. The POC must not contact customers or production services.

## Desired outcome

- Read synthetic order events from local JSON.
- Produce a status summary matching expected counts.
- Demonstrate where a notification would occur without delivering one.
- Package setup, tests, evaluation, and known limitations for review.

## Constraints and exclusions

- Use only Python standard library and synthetic data.
- Keep notification integration mocked with no external calls.
- Do not claim production readiness, customer outcomes, or deployment.

The POC evaluates a bounded status-summary workflow, not a production dashboard, customer outcome, or integration platform.
