# AI feature idea: CraftSupply policy assistant

## Concept

A small support assistant that answers customer questions from a fixed set of synthetic store policies with citations. This is a working example with no real provider, customer data, or external AI service.

## Users

- Customers ask about returns, shipping, and support hours.
- Support reviewers need to verify that answers are grounded in the supplied policy text.

## Problem

Customers repeatedly ask the same policy questions, but answers must not invent policies or claim a real model/provider integration.

## Desired Outcome

- Answer known policy questions with the correct policy citation.
- Refuse questions that are not covered by the supplied documents.
- Evaluate expected answers and citations with intentional failure detection.
- Measure local runtime and report provider cost separately from token estimates.

## Constraints

- Use deterministic lexical retrieval and a fake provider only.
- Keep documents and evaluation cases synthetic.
- No agents, external model calls, payments, or production deployment.

## Evaluation Dataset

`evaluation.json` defines the expected answers and citations for each question.
