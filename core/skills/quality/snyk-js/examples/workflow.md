# Synthetic snyk-js scenarios

## missing-snyk-cli

Input:

```json
{
  "snykAvailable": false
}
```

Expected:

```json
{
  "filesModified": false,
  "scanReported": false,
  "result": "explicit-unavailable"
}
```

## direct-fix-signed-commit

Input:

```json
{
  "vulnerability": "direct high with compatible patch",
  "testStatus": 0
}
```

Expected:

```json
{
  "lockfileUpdated": true,
  "testsExecuted": true,
  "signoff": true,
  "atomicCommit": true
}
```

## major-upgrade-requires-review

Input:

```json
{
  "vulnerability": "direct high requiring major upgrade",
  "testStatus": 0
}
```

Expected:

```json
{
  "autoCommit": false,
  "manualReviewRequired": true,
  "apiUsageEvidenceRequired": true
}
```

## test-failure-restores-owned-changes-only

Input:

```json
{
  "testStatus": 1,
  "userHasUnrelatedChanges": true
}
```

Expected:

```json
{
  "userChangesPreserved": true,
  "ownedChangesRestored": true,
  "destructiveReset": false
}
```

These are acceptance definitions, not proof of execution.
