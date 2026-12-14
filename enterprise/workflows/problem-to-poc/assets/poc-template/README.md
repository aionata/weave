# Enterprise POC template

A working DeliveryETA proof of concept that reads synthetic order events from local JSON, computes a status summary, and uses a mocked notification provider.

## Run

```bash
python3 -B assets/poc-template/poc.py
python3 -B assets/poc-template/test_poc.py
```

## Boundaries

- Synthetic data is stored in `data/events.json`.
- Local JSON input is a real local integration.
- Notifications are a mocked external integration; no provider call or delivery occurs.
- The template demonstrates implementation and evaluation, not production readiness.
