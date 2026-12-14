# Behavioral evidence capture

`capture-behavior.py` executes one argument vector without a shell and writes one exclusive JSON report. It records canonical capability/version/type, scenario and fixture, command, exit status, expected and actual output, functional assertions, timestamp, duration, evidence level, and limitations. It always reports `compatibilityStatus: "Untested"`; collecting evidence never upgrades compatibility.

Evidence levels are distinct:

- `local-runner`: a deterministic local command.
- `installed-output`: execution from installed output, with isolation established by the scenario.
- `ai-host`: **unsupported through this wrapper**. Requests are rejected before command execution or report creation, including when complete host metadata is supplied.

Host, version, adapter, and model metadata are descriptive only; they cannot prove execution. Actual AI-host evidence requires a separately reviewed invocation mechanism with observable host evidence. A real invocation also does not automatically establish capability correctness, compatibility, repeatability, or production readiness.

Example using a synthetic command:

```sh
python3 scripts/evidence/capture-behavior.py \
  --capability weave.design.find-usage \
  --scenario synthetic-example \
  --evidence-level local-runner \
  --limitation "Synthetic command only" \
  --out /tmp/find-usage-evidence.json \
  --expect-exit 0 \
  --expect-stdout expected-output \
  --command node -e "console.log('expected-output')"
```

Use only synthetic or approved inputs and outputs. Failed assertions produce a failed report and exit 1. Existing evidence files are never overwritten. Host, provider, platform, legal, regulatory, and production claims require separate evidence.
