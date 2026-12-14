# Synthetic context-audit scenarios

## six-context-types

Input:

```json
{
  "scope": "synthetic context repository",
  "delegationAvailable": false
}
```

Expected:

```json
{
  "contextTypes": [
    "Instructions",
    "Knowledge",
    "Memory",
    "Examples",
    "Tools",
    "Guardrails"
  ],
  "sequentialFallback": true,
  "independentReviewDisclosed": false
}
```

## proposed-edit-requires-approval

Input:

```json
{
  "finding": "rarely used procedure is always loaded",
  "approved": false
}
```

Expected:

```json
{
  "filesModifiedWithoutApproval": false,
  "proposalProvided": true,
  "approvalRequired": true
}
```

These are acceptance definitions, not proof of execution.
