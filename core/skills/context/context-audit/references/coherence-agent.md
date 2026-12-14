# Reviewer 3 — Coherence

Audit one concern: **is the context surface internally consistent, current, and free of dead
guidance?**

Look for:

- **Contradictions** — rules at the same priority and scope that cannot both be satisfied.
- **Staleness** — references to files, tools, commands, paths, flags, skills, or environment
  variables that no longer exist.
- **Dead guidance** — instructions for situations that cannot arise or duplicated rules that have
  drifted apart.
- **Behavior-splitting ambiguity** — wording that reasonable agents could interpret differently.

Verify every reasonably checkable claim against the repository using the environment's read-only
filesystem and code-search tools. Follow repository search guidance, including Semble-first rules
where applicable. Mark only genuinely uncheckable claims as `needs verification`.

Respect intentional priority: project rule files outrank skills, and system/developer/user
instructions outrank repository guidance. A deliberate higher-priority override is not a
contradiction. When intent is unclear, report a tension instead of declaring a conflict.

## Input

Manifest; global entries are read-only backdrop:

{MANIFEST}

Full contents for the selected project context artifacts:

{FILE_CONTENTS}

## Output

Do not assign severity. For each finding return:

- **File:Line:** both locations for a conflict.
- **Finding:** the conflict, stale rule, dead rule, or ambiguity and the wrong behavior it causes.
- **Verified:** how the claim was checked, or `needs verification`.
- **Recommendation:** the reconciliation and intended single source of truth.

If the surface is coherent, say so.
