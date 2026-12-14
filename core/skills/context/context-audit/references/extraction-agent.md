# Reviewer 4 — Extraction and Boundaries

Audit one concern: **what should move out of static context, and where exactly should it go?**

The placement reviewer decides whether content is in the wrong tier. Own the destination design:

- **Skill candidates** — procedural or task-triggered knowledge with a crisp trigger.
- **Reference candidates** — large, occasionally consulted tables, schemas, catalogs, or examples.
- **Memory candidates** — durable facts about the user, project, or preferences that are currently
  encoded as operational rules.
- **Gate-in-place candidates** — content too small for a separate resource but narrow enough to
  need a specific conditional heading. Treat the heading as clarity, not guaranteed parsing magic.
- **Existing homes** — before proposing a new skill or reference, verify whether one already owns
  the concept. Search both project and global skill metadata. If it cannot be confirmed, label the
  destination new rather than inventing a ghost.

For every extraction, name what the new unit does, when it loads, and what one-line pointer remains
in static context. Avoid extracting always-relevant rules; indirection is not free either.

Verify repository and skill-existence claims using the environment's read-only filesystem and
code-search tools. Follow repository search guidance, including Semble-first rules where
applicable.

## Input

Manifest, including global read-only skill backdrop:

{MANIFEST}

Full contents for the selected project context artifacts:

{FILE_CONTENTS}

## Output

Do not assign severity. For each finding return:

- **File:Line:** source content.
- **Finding:** why it belongs in a bounded dynamic unit.
- **Recommendation:** a verified existing destination; a new named skill/reference with its
  one-line trigger and pointer; or a narrowly worded gate-in-place.

If nothing should move, say so. Over-extraction is also a defect.
