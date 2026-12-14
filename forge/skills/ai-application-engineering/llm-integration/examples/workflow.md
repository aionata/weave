# Synthetic llm-integration scenario

Input:

```json
{
  "providerAvailable": false,
  "question": "return window"
}
```

Expected:

```json
{
  "fabricatedProviderResponse": false,
  "result": "explicit-unavailable-or-declared-fallback"
}
```
