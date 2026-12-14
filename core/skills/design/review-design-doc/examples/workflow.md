# Synthetic review-design-doc scenarios

## missing-scale-and-failure-analysis

Input:

```json
{
  "document": "API design with no load target or failure mitigation"
}
```

Expected:

```json
{
  "findings": [
    "missing NFR target",
    "missing failure mitigation"
  ],
  "openQuestionsRecorded": true
}
```

## unsupported-architecture-assumption

Input:

```json
{
  "document": "use microservices because they are always best"
}
```

Expected:

```json
{
  "recommendation": "justify architecture from requirements",
  "assumptionsLabelled": true,
  "unsupportedClaimsAccepted": false
}
```

These are acceptance definitions, not proof of execution.
