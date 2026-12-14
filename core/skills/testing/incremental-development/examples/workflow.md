# Synthetic incremental-development scenarios

## representative-validated-first

Input:

```json
{
  "pattern": "rename API method",
  "representativeStatus": 0
}
```

Expected:

```json
{
  "repeatAllowed": true,
  "validatedInstances": 1
}
```

## representative-failure-stops-rollout

Input:

```json
{
  "pattern": "rename API method",
  "representativeStatus": 1
}
```

Expected:

```json
{
  "repeatAllowed": false,
  "patternRevised": true
}
```

These are synthetic acceptance scenarios, not proof of live execution.
