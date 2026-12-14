# Synthetic clean-changed-files scenarios

## changed-region-quality-pass

Input:

```json
{
  "changedPaths": [
    "src/feature.ts"
  ],
  "qualityCommand": "project lint"
}
```

Expected:

```json
{
  "coveredPaths": [
    "src/feature.ts"
  ],
  "status": 0,
  "scope": "changed-region"
}
```

## quality-failure-visible

Input:

```json
{
  "changedPaths": [
    "src/feature.ts"
  ],
  "qualityCommand": "failing test"
}
```

Expected:

```json
{
  "status": 1,
  "reportedAsPass": false,
  "logCaptured": true
}
```

These are synthetic acceptance scenarios, not proof of live execution.
