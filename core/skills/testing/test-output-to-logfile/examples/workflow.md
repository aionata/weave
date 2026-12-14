# Synthetic test-output-to-logfile scenarios

## failing-command

Input:

```json
{
  "command": [
    "bash",
    "-c",
    "printf 'boom\\n'; exit 7"
  ]
}
```

Expected:

```json
{
  "exitStatus": 7,
  "logContains": "boom",
  "result": "failure"
}
```

## successful-command

Input:

```json
{
  "command": [
    "bash",
    "-c",
    "printf 'ok\\n'"
  ]
}
```

Expected:

```json
{
  "exitStatus": 0,
  "logContains": "ok",
  "result": "success"
}
```

These are synthetic acceptance scenarios, not proof of live execution.
