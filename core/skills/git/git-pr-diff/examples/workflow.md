# Synthetic git-pr-diff scenarios

## merge-base-with-upstream-change

Input:

```json
{
  "base": "main",
  "feature": "feature",
  "upstreamChange": "upstream.txt",
  "featureChange": "feature.txt"
}
```

Expected:

```json
{
  "changedFiles": [
    "feature.txt"
  ],
  "excludedFiles": [
    "upstream.txt"
  ]
}
```

## missing-merge-base

Input:

```json
{
  "base": "unrelated-history",
  "feature": "feature"
}
```

Expected:

```json
{
  "result": "explicit-stop",
  "diffCalculated": false
}
```

These are synthetic acceptance scenarios, not proof of live execution.
