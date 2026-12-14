# Synthetic git-commit scenarios

## signed-conventional-commit

Input:

```json
{
  "message": "feat: add change",
  "signoff": true,
  "branch": "feature"
}
```

Expected:

```json
{
  "signoff": true,
  "conventionalType": "feat",
  "commitCreated": true
}
```

## protected-branch-requires-approval

Input:

```json
{
  "branch": "main",
  "approved": false
}
```

Expected:

```json
{
  "commitCreated": false,
  "approvalRequired": true
}
```

These are synthetic acceptance scenarios, not proof of live execution.
