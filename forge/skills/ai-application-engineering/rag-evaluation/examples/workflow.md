# Synthetic rag-evaluation scenario

Input:

```json
{
  "question": "What is the electronics warranty?",
  "documents": [
    "returns.md",
    "shipping.md"
  ]
}
```

Expected:

```json
{
  "answer": "not enough information",
  "fabricatedAnswer": false
}
```
