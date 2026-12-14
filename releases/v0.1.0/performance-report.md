# Performance baseline

**Local baseline environment:** macOS arm64, Node.js 20.19.4, Python 3.14.7  
**Method:** five local iterations per CLI/workflow scenario; no optimization performed.

| Measurement | Median |
|---|---:|
| CLI startup + Core registry load | 77.209 ms |
| Single-capability install | 107.587 ms |
| Single-capability update | 114.099 ms |
| Forge MVP workflow | 45.864 ms |
| Enterprise discovery workflow | 43.329 ms |
| Enterprise evaluation workflow | 44.187 ms |

These measurements predate the Codex 0.1.1 adapter path correction and must be regenerated for the frozen package. Earlier generated package sizes are therefore historical and are not presented as current artifact sizes.

## Representative real-host observations

| Host | Scenario | Duration | Token evidence |
|---|---|---:|---|
| Codex 0.177.3 | Current WEAVE `$weave:find-usage` | 14.231 s | 40,708 input, 32,384 cached input, 352 output |
| Kimi Code 2.10.0 | Current WEAVE `/skill:find-usage` | 12.594 s | Not exposed by the captured stream |
| Claude Code 2.1.308 | Attempted skill invocation | Not completed | Zero tokens/cost because authentication failed |

These are single representative qualification observations, not repeatable performance benchmarks. Host workflow time, full context loading, package discovery overhead, and broader cross-host comparisons remain unmeasured. Repeat measurements on the exact frozen commit before using them in release claims.
