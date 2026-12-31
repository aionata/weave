# WEAVE roadmap

This roadmap lists proposed future work only. Nothing on this page is implemented, released, or supported.

## Proposed agents

The following agents are **proposed, not implemented**. They are not canonical capabilities, are not included in the 75 canonical capabilities counted by the registry, and make no current-capability claims. Each requires separate design, tests, security review, and actual-host qualification before any inclusion.

| Proposed agent | Responsibility | Required boundary |
| --- | --- | --- |
| Ontology Curator | Review proposed ontology changes, provenance, duplicates, and parent impacts | Human review before accepted context or publication |
| Automation Test Coordinator | Convert confirmed synthetic scope into browser runs and review evidence | Human-sensitive actions and no production credentials or external writes |
| Capability Reviewer | Check schemas, dependencies, tests, licensing, safety, and compatibility evidence | Maintainer approval before registry inclusion or publishing |

These boundaries are minimums, not authorizations. Any implementation must preserve WEAVE's existing rules: no simulated success, no unapproved external writes, and no compatibility claims without recorded actual-host evidence.
