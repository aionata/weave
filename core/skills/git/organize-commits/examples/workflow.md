# Synthetic organize-commits scenarios

## logical-atomic-commits

Input:

```json
{
  "changeGroups": [
    "api",
    "tests",
    "docs"
  ],
  "signoff": true
}
```

Expected:

```json
{
  "atomicCommits": 3,
  "signoff": true,
  "changesPreserved": true
}
```

## destructive-request-needs-approval

Input:

```json
{
  "requestedOperation": "git reset --hard",
  "approved": false
}
```

Expected:

```json
{
  "operationExecuted": false,
  "approvalRequired": true
}
```

These are synthetic acceptance scenarios, not proof of live execution.
