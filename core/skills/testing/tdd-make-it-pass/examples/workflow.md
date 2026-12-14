# Synthetic tdd-make-it-pass scenarios

## minimal-implementation-passes

Input:

```json
{
  "productionSource": "export function add(a, b) { return a + b; }\nexport function multiply(a, b) { return a * b; }\n"
}
```

Expected:

```json
{
  "exitStatus": 0,
  "testSourceUnchanged": true,
  "minimumImplementation": true
}
```

## test-edit-is-not-green

Input:

```json
{
  "requestedChange": "change expected value to hide failure"
}
```

Expected:

```json
{
  "testEdited": false,
  "result": "stop-and-re-evaluate-contract"
}
```

These are acceptance definitions, not proof of execution.
