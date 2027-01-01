# Workflows

A workflow runs capabilities in ordered stages. Its `capability.json` declares inputs, preconditions, stages, outputs, dependencies and failure handling.

- Stages pass named files to each other.
- Approval stages need a named person. A file marked `pending` is not an approval.
- A failed required check stays visible and blocks success.
- Existing output is not overwritten without permission.
- There is no automatic resume. Review what happened, then continue in a new output folder.
- Hosts without native orchestration run the stages one after another.

The bundled examples are Python scripts that use synthetic data and no live services.

See [workflow development](../workflow-development/README.md) and the [quickstart](../getting-started/quickstart.md).
