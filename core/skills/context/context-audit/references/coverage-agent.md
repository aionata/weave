# Reviewer 2 — Six Context Types

Audit one concern: **does the context surface provide the six types an agent needs in a reasonable
balance?**

- **Instructions** — role, goals, boundaries.
- **Knowledge** — architecture, domain data, and key documentation.
- **Memory** — short-term state and durable project knowledge.
- **Examples** — demonstrations and reference patterns.
- **Tools** — APIs, scripts, and services the agent can invoke.
- **Guardrails** — hard constraints, formatting rules, and safety checks.

For each type, mark `ok`, `thin`, or `missing`. Flag a gap only when filling it would concretely
improve agent behavior. A tiny repository need not richly populate all six types. The right home
may be a dynamic skill or reference rather than more static prose.

## Input

Manifest; include global read-only backdrop when judging coverage:

{MANIFEST}

Full contents for the selected project context artifacts:

{FILE_CONTENTS}

## Output

Start with a one-line six-type coverage map. Do not assign severity. For each finding return:

- **File:Line:** the gap location or proposed owner.
- **Finding:** the missing or thin type and its concrete consequence.
- **Recommendation:** the minimal addition and its static or dynamic home.

If coverage is sound, say so. Do not manufacture gaps to complete the set.
