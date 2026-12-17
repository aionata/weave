# Synthetic local browser check

Serve a local synthetic page on `http://localhost:3000` whose `h1` contains `Synthetic Home`, then use the exact invocation in `WORKFLOW.md`. The example scope contains no credentials or external destination.

The runner generates its Playwright suite only under the approved output, executes one headless browser case, and writes scope analysis, raw and Markdown reports, validation metadata, a screenshot, and a DOM snapshot. It creates `RUN_COMPLETE` only when the scoped assertion and evidence are complete. No project files are changed without a separate exact one-time approval token.

To exercise manual authentication, add non-credential instructions under `manualAuthentication`, omit `--headless`, and complete only authentication or authorization in the visible browser before entering the displayed confirmation token. Temporary storage state and the browser profile are removed after the run. This synthetic execution provides no production certification or AI-host compatibility evidence.
