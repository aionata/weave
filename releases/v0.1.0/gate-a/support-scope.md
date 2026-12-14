# Host and operating-system support scope

Current frozen-candidate qualification uses Kimi Code 2.10.0 on macOS 26.5.2 arm64 with `weave.design.find-usage` 1.0.0 in the synthetic billing pilot. Two independent actual-host invocations produced correct functional results. All broader canonical compatibility remains Untested.

## Evidence levels

1. Structural adapter validity.
2. Host discovery.
3. Actual host invocation.
4. Runtime execution.
5. Functional correctness.
6. Repeatability.

A generated adapter directory is not host discovery. CLI detection is not invocation. A host process starting is not functional correctness. One successful run is not repeatability.

## Existing evidence matrix

| Host | Recorded host version | OS | Evidence available | Evidence missing | Intended support status |
|---|---|---|---|---|---|
| Claude Code | 2.1.308 | macOS | Structural package inspection; actual attempt stopped at authentication | Discovery, skill invocation, execution, functional result, repeatability | Unsupported pending evidence; no invocation claim |
| Codex | 0.177.3 / adapter 0.1.1 | macOS | Recorded discovery of 24 skills and actual `find-usage` invocation with expected file/line output | Current frozen-candidate execution, broader capabilities/workflows, independent current-scope review, repeatability | Excluded from this pilot; representative historical evidence only |
| Kimi Code | 2.10.0 / adapter 0.1.0 | macOS | Two frozen-candidate native `find-usage` invocations with real read/search calls and expected output | Broader capabilities/workflows and real projects | Qualified for the synthetic billing pilot only; all other scopes excluded |
| Any host | Any | Linux | None | All evidence levels | Untested and unsupported |
| Any host | Any | Windows | None | All evidence levels | Untested and unsupported |

Evidence records are under `../evidence/`. They are historical/current-working-tree records, not proof for a future frozen candidate.

## Audience information required

Aionata Labs product governance must obtain from the intended internal audience:

- Actual AI hosts, host versions, and adapter compatibility requirements.
- Operating systems and filesystem constraints.
- Project languages, frameworks, and repository layouts.
- Capabilities and workflows expected during the rollout.
- Required external CLIs, MCP servers, credentials, and network restrictions.
- Read-only versus external-write needs and organizational approval boundaries.
- Feedback availability and tolerance for experimental behavior.

The synthetic billing pilot and its Kimi/macOS support scope are approved by the project owner. Audience inventory for additional real projects remains pending and is not part of this approval. Do not assume all Aionata projects share one host, OS, language, or workflow.

## Minimum qualification for each intended combination

Before a combination is advertised as supported for Gate A:

1. Validate the generated adapter structure.
2. Confirm the actual host discovers the installed capability.
3. Invoke the capability through the actual host-facing mechanism.
4. Record runtime execution and tool calls.
5. Assert functional results against controlled expected outputs.
6. Repeat the scenario and record consistent functional outcomes.

Cover the capabilities and workflows the audience will actually use, including failure behavior. Existing `find-usage` records support only that scenario after review; they do not qualify Enterprise workflows or integrations.

If this evidence is unavailable, exclude the combination from the support statement and keep its status Untested. Gate A does not require all hosts, all operating systems, or all 73 capabilities to be qualified.
