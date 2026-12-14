# AI feature architecture

- Ingest synthetic Markdown policies.
- Retrieve the document with the highest lexical overlap.
- Return grounded text and citations or `not enough information`.
- Evaluate expected answers and citations with intentional failure reporting.
- Measure runtime and token estimates separately from provider cost.

Provider, credentials, production model, and external deployment are outside this example.
