# Kimi Code WEAVE qualification report

**Host:** Kimi Code 2.10.0  
**Adapter:** 0.1.0  
**Qualified capability:** `weave.design.find-usage` 1.0.0  
**Scope:** synthetic billing pilot on macOS 26.5.2 arm64

Two independent invocations against a pristine frozen-candidate installation used native `/skill:find-usage` and only Read/Grep/Glob. Both identified the production definition at `billing.py:1` and invocation at `billing.py:6`.

- Source commit: `8aa990712597443303a3d0a830fd9c138cf03925`
- Candidate SHA-256: `6080970acf9c77cfb4096fe7ec9391b77072442349c79351083402be4df4317a`
- Evidence: `frozen-qualification.json`, `logs/final-run-1.jsonl`, and `logs/final-run-2.jsonl`

Only this synthetic macOS scenario is qualified. Other capabilities, workflows, hosts, and operating systems remain unverified. No production readiness is claimed.
