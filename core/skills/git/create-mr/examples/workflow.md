# Synthetic create-mr scenarios

## create-github-draft

Input:

```json
{
  "provider": "github",
  "sourceBranch": "feature",
  "targetBranch": "main",
  "draft": true
}
```

Expected:

```json
{
  "operation": "pull-requests.create",
  "draft": true,
  "readbackVerified": true
}
```

## provider-unavailable-blocks-write

Input:

```json
{
  "provider": "gitlab",
  "cliAvailable": false
}
```

Expected:

```json
{
  "externalWrite": false,
  "result": "explicit-unavailable",
  "urlInvented": false
}
```

These are synthetic acceptance scenarios, not proof of live execution.
