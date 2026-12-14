# Synthetic connector-reliability scenario

Input:

```json
{
  "readResponses": [
    429,
    200
  ],
  "writeResponse": 500
}
```

Expected:

```json
{
  "readAttempts": 2,
  "writeRetries": 0,
  "liveProviderClaimed": false
}
```
