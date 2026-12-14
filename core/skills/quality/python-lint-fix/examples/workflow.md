# Synthetic python-lint-fix scenarios

## ruff-auto-fix-sequence

Input:

```json
{
  "projectUsesUv": false,
  "target": "src"
}
```

Expected:

```json
{
  "commands": [
    [
      "check",
      "--fix",
      "src"
    ],
    [
      "format",
      "src"
    ],
    [
      "check",
      "src"
    ]
  ],
  "status": 0
}
```

## ruff-unavailable

Input:

```json
{
  "ruffAvailable": false,
  "target": "src"
}
```

Expected:

```json
{
  "filesModified": false,
  "result": "explicit-unavailable"
}
```

These are acceptance definitions, not proof of execution.
