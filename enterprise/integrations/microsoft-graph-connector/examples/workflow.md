# Synthetic Microsoft Graph usage

```python
from connector import GraphConnector

connector = GraphConnector(token_provider, fake_transport)
profile = connector.get_me(select=["id", "displayName"])
messages = connector.list_messages(top=5)
all_messages = connector.list_all("/me/messages")
```

The example requires an injected token provider and transport. Repository tests use only synthetic responses and never call Microsoft Graph. Live use requires separately approved tenant access, least-privilege consent, secret management, and evidence recording.
