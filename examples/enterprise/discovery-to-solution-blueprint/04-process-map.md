# Current and future process map

## Current process

Driver updates milestone → operations receives update manually → customer asks support → support calls operations → operations checks systems and replies.

## Proposed process

Driver updates milestone → deterministic integration validates and records status → shared read model updates → support searches order reference → delayed/failed updates create visible exceptions.

## Controls and failure paths

- Validate order references and milestone schema.
- Prevent unauthorized reads/writes.
- Detect stale updates and expose operational exceptions.
- Preserve source-system ownership and avoid duplicate status records.
