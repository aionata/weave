# Synthetic backend-reliability scenario

Input:

```json
{
  "slotId": 1,
  "idempotencyKey": "booking-1",
  "repeatRequest": true
}
```

Expected:

```json
{
  "duplicateBookings": 0,
  "idempotent": true,
  "jobs": 1,
  "externalNotification": false
}
```
