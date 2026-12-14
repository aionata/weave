# Synthetic review-for-regressions scenarios

## verified-regression-finding

Input:

```json
{
  "change": "rename public method",
  "unchangedCaller": "src/caller.ts:42"
}
```

Expected:

```json
{
  "findingCount": 1,
  "evidence": [
    "src/caller.ts:42"
  ],
  "severity": "high"
}
```

## unverified-finding-omitted

Input:

```json
{
  "suspectedIssue": "possible timeout",
  "evidenceAvailable": false
}
```

Expected:

```json
{
  "findingCount": 0,
  "unassessedDisclosed": true
}
```

These are synthetic acceptance scenarios, not proof of live execution.
