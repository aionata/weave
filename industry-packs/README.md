# Industry solution packs

Industry packs provide reusable domain context for WEAVE Enterprise workflows. They contain no implementation skills and never replace customer discovery, legal review, compliance certification, or production testing.

Every pack has a `pack.json` manifest, nine required knowledge references, and a synthetic evaluation dataset with expected results. Packs depend on Enterprise capabilities by stable ID and version range. Telecom and Enterprise IT establish the framework; other packs use the same validator.

Validate all packs:

```sh
python3 industry-packs/scripts/validate-packs.py
```

A passing structural check is not regulatory approval, host compatibility, or production readiness. Financial Services and Healthcare require jurisdiction-specific review and human decision gates. KPI definitions are measurement starting points, not claimed customer values.
