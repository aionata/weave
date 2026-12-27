# WEAVE v0.1.1 release scope

**Status:** SCOPE DECIDED; CANDIDATE NOT FROZEN OR APPROVED
**Public release authorized:** false
**Distribution authorized:** false

## Human scope decision

The project owner selected the following scope in the release-readiness conversation:

- Candidate version: **0.1.1**.
- Intended outcome: **public release**, subject to every remaining qualification and authorization gate.
- Intended audience: public recipients once separately authorized; the former three-account synthetic-pilot restriction does not apply to this target.
- Host and operating system: **Kimi Code on macOS arm64**. Record the exact host and OS versions during actual execution; the available baseline is Kimi Code 2.10.0 on macOS 26.5.2 arm64.

This decision selects a release target. It is not a release approval, a candidate freeze, a support claim, or permission to publish or distribute.

## Qualification scope

Qualify these capabilities at version 1.0.0 on the frozen v0.1.1 candidate:

1. `weave.industry.ontology-generator`.
2. `weave.quality.automation-test`.
3. `weave.design.find-usage`.

The candidate may contain the complete canonical registry, but structural validation of other capabilities must not be presented as actual-host qualification or production support. Claude Code, Codex, Linux, Windows, Enterprise workflow execution, live providers, and broad 75-capability compatibility are excluded unless separately tested and approved.

## Source and identity boundary

The scope discussion started from merged `main` commit `c7c0ba41c02738159b7581a3df0f373aba66f3a8`. This is a base reference, not the frozen release commit. Release-preparation changes require a later source freeze and a distinct candidate SHA-256.

No source snapshot, candidate hash, test result, actual-host result, operational exercise, or human approval from an earlier candidate is carried forward as v0.1.1 evidence. Historical records remain unchanged and must not be represented as current qualification.

## Remaining gates

1. Make release generation and candidate verification version-aware and prepare unapproved v0.1.1 metadata.
2. Freeze the corrected source and build a deterministic candidate.
3. Repeat candidate, installed-consumer, security, and dependency checks on the exact source identity.
4. Execute all three scoped capabilities through actual Kimi Code on macOS, recording discovery, invocation, runtime behavior, functional correctness, and repeatability.
5. Establish and verify a public-appropriate private vulnerability-reporting destination and complete public-release operational controls.
6. Obtain explicit human public-release approval, followed by separate tagging, publication, and distribution authorization.
