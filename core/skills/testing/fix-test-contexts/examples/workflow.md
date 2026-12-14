# Synthetic fix-test-contexts scenarios

## nested-contexts-simplified

Input:

```json
{
  "nestedContexts": 3,
  "assertions": [
    "returns success"
  ]
}
```

Expected:

```json
{
  "nestedContexts": 1,
  "assertionsPreserved": true,
  "testsPass": true
}
```

## behavior-change-is-out-of-scope

Input:

```json
{
  "requestedAssertionChange": true
}
```

Expected:

```json
{
  "result": "stop-separate-behavior-work",
  "testsModifiedToPass": false
}
```

These are synthetic acceptance scenarios, not proof of live execution.
