# Synthetic example

These examples use only Bash and produce no external writes. They demonstrate the expected reporting contract, not evidence that host compatibility has been verified.

## Success

Input argument vector:

```json
["bash", "-c", "printf 'ok\\n'"]
```

Expected command status: `0`.

Expected log content:

```text
ok
```

Report the zero status and log path. Do not add a failure excerpt.

## Failure

Input argument vector:

```json
["bash", "-c", "printf 'boom\\n'; exit 7"]
```

Expected command status: `7`.

Expected log content:

```text
boom
```

Report failure with status `7`, the log path, and the relevant `boom` excerpt. Do not convert the status to zero or continue as though the command passed.
