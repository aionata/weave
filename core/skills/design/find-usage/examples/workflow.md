# Synthetic find-usage scenarios

## class-usage-tracing

Input:

```json
{
  "symbol": "Calculator",
  "productionSource": "export class Calculator {}\nconst calculator = new Calculator();\ncalculator.add(1, 2);\n"
}
```

Expected:

```json
{
  "evidence": [
    "Calculator",
    "new Calculator",
    ".add("
  ],
  "excludeTests": true
}
```

## unused-public-method

Input:

```json
{
  "symbol": "Calculator.reset",
  "callSites": []
}
```

Expected:

```json
{
  "unusedMethods": [
    "reset"
  ],
  "inventedCallSites": false
}
```

These are acceptance definitions, not proof of execution.
