# Synthetic review-your-work scenarios

## verified-finding-fixed

Input:

```json
{
  "finding": "missing null check",
  "fixApproved": true,
  "testStatus": 0
}
```

Expected:

```json
{
  "findingResolved": true,
  "testsExecuted": true,
  "status": 0
}
```

## unverified-fix-not-complete

Input:

```json
{
  "finding": "missing null check",
  "testStatus": 1
}
```

Expected:

```json
{
  "reportedComplete": false,
  "failureVisible": true
}
```

These are synthetic acceptance scenarios, not proof of live execution.
