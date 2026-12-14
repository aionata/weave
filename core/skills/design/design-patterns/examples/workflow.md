# Synthetic design-patterns scenarios

## pattern-justified-by-forces

Input:

```json
{
  "problem": "payment algorithms change independently and require interchangeable behavior"
}
```

Expected:

```json
{
  "candidatePatterns": [
    "strategy"
  ],
  "rationale": "interchangeable behavior",
  "simplestDesignEvaluated": true
}
```

## no-pattern-ceremony

Input:

```json
{
  "problem": "one short linear data conversion script"
}
```

Expected:

```json
{
  "patternAssigned": false,
  "recommendation": "simplest design"
}
```

These are acceptance definitions, not proof of execution.
