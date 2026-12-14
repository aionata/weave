# Synthetic tdd-refactor scenarios

## behavior-preserving-refactor

Input:

```json
{
  "productionSource": "export function add(a, b) { return a + b; }\nexport const multiply = (a, b) => a * b;\n"
}
```

Expected:

```json
{
  "exitStatus": 0,
  "testSourceUnchanged": true,
  "behaviorChanged": false
}
```

## review-finding-requires-verification

Input:

```json
{
  "candidateFinding": "possible API regression",
  "evidenceAvailable": false
}
```

Expected:

```json
{
  "findingApplied": false,
  "verifyBeforeChange": true,
  "testsRerun": true
}
```

These are acceptance definitions, not proof of execution.
