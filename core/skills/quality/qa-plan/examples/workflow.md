# Synthetic qa-plan scenarios

## browser-observable-plan

Input:

```json
{
  "changedFeature": "saved-theme-preference",
  "applicationUrl": "https://qa.example.test"
}
```

Expected:

```json
{
  "changedFeature": "saved-theme-preference",
  "browserSteps": [
    "open settings",
    "change theme",
    "reload and verify persistence"
  ],
  "terminalInstructions": false,
  "browserRunClaimed": false
}
```

## missing-app-access

Input:

```json
{
  "changedFeature": "saved-theme-preference",
  "applicationUrl": null
}
```

Expected:

```json
{
  "reportedAsPass": false,
  "accessBlockersDocumented": true,
  "setupQuestionsIncluded": true
}
```

These are acceptance definitions, not proof of execution.
