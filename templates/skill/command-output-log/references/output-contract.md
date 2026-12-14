# Output contract

Return these fields in a short summary:

- **Status:** the exact command exit status, or `not executed` with the startup/validation reason.
- **Log file:** the absolute path selected for the complete stdout/stderr log.
- **Result:** one sentence describing success or failure from the actual status.
- **Failure excerpt:** when applicable, the relevant error lines without secret values.

Do not claim success from log contents alone. Do not claim failure when the command did not execute. Preserve the log after reporting it.
