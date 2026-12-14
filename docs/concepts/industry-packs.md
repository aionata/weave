# Industry packs

Industry packs provide glossaries, common processes, typical systems, integration patterns, reference architecture considerations, KPI definitions, discovery questions, synthetic demos, evaluation datasets, and regulatory considerations. They reference Enterprise implementation capabilities by ID instead of copying skills.

Six Draft packs are present: Telecom, Enterprise IT, Financial Services, Retail, Manufacturing, and Healthcare. Validate them with:

```sh
python3 industry-packs/scripts/validate-packs.py
```

The validator checks required references, synthetic expected results, dependency-based composition, and regulatory flags. It does not verify domain correctness for a customer, host execution, or legal compliance.

Financial Services and Healthcare require jurisdiction-specific review and human decision gates. All packs explicitly disclaim legal advice and compliance certification. KPI entries are definitions to investigate, not measured customer performance.

Use pack context during discovery and evaluation, then record customer facts separately from assumptions and unknowns. See the [pack framework](../../industry-packs/README.md) and [Enterprise overview](../enterprise/overview.md).
