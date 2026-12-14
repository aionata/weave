# API and data design

## Documents

`knowledge/<name>.md` contains synthetic policy text.

## Operations

- `retrieve(question)`: return the best-supported document or no match.
- `answer(question)`: return grounded text and citations or `not enough information`.
- `evaluate(case)`: compare expected answer and citations and report failures.

All operations are deterministic and make no external writes.
