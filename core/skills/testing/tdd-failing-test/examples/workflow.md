# Synthetic tdd-failing-test scenarios

## intended-failing-test

Input:

```json
{
  "behavior": "multiply two numbers",
  "productionSource": "export function add(a, b) { return a + b; }\n",
  "testSource": "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { multiply } from './math.js';\n\ntest('multiply', () => { assert.equal(multiply(2, 3), 6); });\n"
}
```

Expected:

```json
{
  "exitStatus": 1,
  "failureReason": "missing-export",
  "implementationChanged": false
}
```

## unrelated-test-error

Input:

```json
{
  "behavior": "multiply two numbers",
  "testError": "test imports missing helper"
}
```

Expected:

```json
{
  "implementationChanged": false,
  "fixTestContext": true,
  "validRed": false
}
```

These are acceptance definitions, not proof of execution.
