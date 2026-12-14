# Reviewer 1 — Static/Dynamic Placement

Audit one concern: **is each piece of project context in the right tier—static and always loaded,
or dynamic and loaded on demand?**

Static rule files spend attention on every turn. Irrelevant task-specific content dilutes the
important rules and can train an agent to treat the whole file as optional. Dynamic skills and
references cost attention only when triggered.

Sweep every section and apply these tests:

- How often is it relevant? Nearly universal rules are correctly static; narrow procedures are not.
- Could a skill own it? Multi-step or domain-specific runbooks usually belong on demand.
- Is reference material masquerading as a rule? Long tables, schemas, catalogs, and examples often
  belong in references.
- Has critical always-relevant guidance been buried in a skill where agents may miss it? That is
  under-static and should also be reported.

Do not flag content merely for being long. Judge relevance per token.

## Input

Manifest; global entries are fixed, read-only backdrop:

{MANIFEST}

Full contents for the selected project context artifacts:

{FILE_CONTENTS}

## Output

Do not assign severity. Return findings with:

- **File:Line:** exact location or section.
- **Finding:** what is misplaced and the behavioral cost.
- **Direction:** `dynamic—skill`, `dynamic—reference`, or `more static`.

Do not design destinations; the extraction reviewer owns that. If placement is clean, say so.
