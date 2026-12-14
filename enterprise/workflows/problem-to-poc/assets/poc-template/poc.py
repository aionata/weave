#!/usr/bin/env python3
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def load_events(path):
    return json.loads(Path(path).read_text())


def summarize(events):
    return {
        "total": len(events),
        "delivered": sum(event["status"] == "delivered" for event in events),
        "in_transit": sum(event["status"] == "in_transit" for event in events),
        "delayed": sum(event["status"] == "delayed" for event in events),
    }


class MockNotifier:
    def __init__(self):
        self.calls = []
        self.externalDelivery = False

    def send(self, summary):
        self.calls.append(summary)
        return {"status": "mocked", "externalDelivery": False}


def run():
    events = load_events(ROOT / "data/events.json")
    summary = summarize(events)
    notifier = MockNotifier()
    notification = notifier.send(summary)
    return {"summary": summary, "notification": notification, "syntheticData": True, "integration": {"localJson": "real-local-integration", "notifications": "mocked-external-integration"}}


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
