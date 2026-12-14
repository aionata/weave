# Synthetic fix-mr scenarios

## collect-only-no-writes

Input:

```json
{
  "reviewUrl": "synthetic-mr",
  "collectOnly": true
}
```

Expected:

```json
{
  "externalWrites": false,
  "commentsTriaged": true
}
```

## readiness-blocked-by-unresolved-finding

Input:

```json
{
  "reviewUrl": "synthetic-mr",
  "unresolvedFindings": 1,
  "pipelineStatus": "success"
}
```

Expected:

```json
{
  "ready": false,
  "threadResolved": false,
  "remainingBlockers": 1
}
```

These are synthetic acceptance scenarios, not proof of live execution.
