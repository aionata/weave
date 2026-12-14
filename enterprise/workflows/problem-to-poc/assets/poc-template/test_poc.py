import json
import unittest
from pathlib import Path

from poc import MockNotifier, ROOT, load_events, summarize


class PocTest(unittest.TestCase):
    def test_summary_matches_expected(self):
        expected = json.loads((ROOT / "expected.json").read_text())
        self.assertEqual(summarize(load_events(ROOT / "data/events.json")), expected)

    def test_notifications_are_mocked(self):
        notifier = MockNotifier()
        result = notifier.send({"delivered": 2})
        self.assertEqual(len(notifier.calls), 1)
        self.assertEqual(result["externalDelivery"], False)
        self.assertEqual(notifier.externalDelivery, False)


if __name__ == "__main__":
    unittest.main()
