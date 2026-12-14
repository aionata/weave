# Synthetic generate-tests scenarios

## behavioral-coverage-added

Input:

```json
{
  "changedBehavior": "reject invalid input",
  "testFramework": "existing-project-suite"
}
```

Expected:

```json
{
  "scenarios": [
    "valid input",
    "invalid input"
  ],
  "testsExecuted": true,
  "status": 0
}
```

## nonexistent-api-not-invented

Input:

```json
{
  "changedBehavior": "call missing helper",
  "apiExists": false
}
```

Expected:

```json
{
  "testsWritten": false,
  "result": "request-missing-api-context"
}
```

These are synthetic acceptance scenarios, not proof of live execution.
