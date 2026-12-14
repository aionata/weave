# Synthetic POC brief: DeliveryETA

## Problem

A support team needs a quick summary of synthetic order statuses to evaluate whether a shared delivery dashboard is worth building. The POC must not contact customers or production services.

## Users

- Support reviewers need delivered, in-transit, and delayed counts.
- Engineering reviewers need reproducible tests and clear integration boundaries.

## Desired Outcome

- Read synthetic order events from local JSON.
- Produce a status summary matching expected counts.
- Demonstrate where a notification would occur without delivering one.
- Package setup, tests, evaluation, and known limitations for review.

## Constraints

- Use only Python standard library and synthetic data.
- Keep notification integration mocked with no external calls.
- Do not claim production readiness, customer outcomes, or deployment.

## Success Criteria

- The summary matches `expected.json`.
- Unit tests pass.
- Local and mocked integrations are labelled explicitly.
- The handover states that no production readiness was evaluated.

## Unknowns

- Which real order API, notification provider, data retention, and production volume apply?
- Which security, scaling, resilience, and operational requirements must be evaluated next?
