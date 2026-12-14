# Synthetic refactor scenarios

## extract-function-preserves-behavior

Input:

```json
{
  "codeSmell": "duplicated conditional in two methods",
  "technique": "Extract Function"
}
```

Expected:

```json
{
  "technique": "Extract Function",
  "behaviorChanged": false,
  "testsPass": true
}
```

## feature-is-not-refactor

Input:

```json
{
  "requestedChange": "add a new retry behavior"
}
```

Expected:

```json
{
  "classifiedAsRefactor": false,
  "separateBehaviorChangeRequired": true
}
```

These are acceptance definitions, not proof of execution.
