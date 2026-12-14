import unittest
from urllib.parse import parse_qs, urlparse

from connector import GraphConnector, GraphConnectorError


class FakeTransport:
    def __init__(self, responses):
        self.responses = list(responses)
        self.calls = []

    def __call__(self, method, url, headers, body):
        self.calls.append({"method": method, "url": url, "headers": headers, "body": body})
        if not self.responses:
            raise AssertionError("No fake response configured")
        return self.responses.pop(0)


class MicrosoftGraphConnectorTest(unittest.TestCase):
    def connector(self, transport, **kwargs):
        return GraphConnector(lambda: "synthetic-token", transport, sleep=lambda _: None, **kwargs)

    def test_profile_and_messages_use_scoped_read_only_requests(self):
        transport = FakeTransport([(200, {"id": "synthetic-user"}), (200, {"value": []})])
        connector = self.connector(transport)
        profile = connector.get_me(select=["id", "displayName"])
        messages = connector.list_messages(top=5)
        self.assertEqual(profile["id"], "synthetic-user")
        self.assertEqual(messages["value"], [])
        self.assertTrue(all(call["method"] == "GET" for call in transport.calls))
        self.assertTrue(all(call["body"] is None for call in transport.calls))
        self.assertEqual(transport.calls[0]["headers"]["authorization"], "Bearer synthetic-token")
        profile_query = parse_qs(urlparse(transport.calls[0]["url"]).query)
        self.assertEqual(profile_query["$select"], ["id,displayName"])
        messages_query = parse_qs(urlparse(transport.calls[1]["url"]).query)
        self.assertEqual(messages_query["$top"], ["5"])

    def test_pagination_collects_items_and_preserves_graph_origin(self):
        next_link = "https://graph.microsoft.com/v1.0/me/messages?%24skip=1"
        transport = FakeTransport([(200, {"value": [{"id": "one"}], "@odata.nextLink": next_link}), (200, {"value": [{"id": "two"}]})])
        items = self.connector(transport).list_all("/me/messages")
        self.assertEqual(items, [{"id": "one"}, {"id": "two"}])
        self.assertEqual(transport.calls[1]["url"], next_link)

    def test_rejects_untrusted_next_link_before_sending_token(self):
        transport = FakeTransport([(200, {"value": [], "@odata.nextLink": "https://untrusted.example/steal"})])
        with self.assertRaises(GraphConnectorError):
            self.connector(transport).list_all("/me/messages")
        self.assertEqual(len(transport.calls), 1)
        self.assertNotIn("untrusted.example", transport.calls[0]["url"])

    def test_rejects_invalid_pages_and_pagination_cycles(self):
        invalid = FakeTransport([(200, {"value": "not-a-list"})])
        with self.assertRaises(GraphConnectorError):
            self.connector(invalid).list_all("/me/messages")
        cycle = FakeTransport([(200, {"value": [], "@odata.nextLink": "https://graph.microsoft.com/v1.0/me/messages?%24skip=1"}), (200, {"value": [], "@odata.nextLink": "https://graph.microsoft.com/v1.0/me/messages?%24skip=1"})])
        with self.assertRaises(GraphConnectorError):
            self.connector(cycle, max_pages=2).list_all("/me/messages")
        self.assertEqual(len(cycle.calls), 2)

    def test_graph_reads_use_bounded_rest_retries(self):
        transport = FakeTransport([(429, {"error": "throttled"}), (200, {"id": "synthetic-user"})])
        profile = self.connector(transport).get_me()
        self.assertEqual(profile["id"], "synthetic-user")
        self.assertEqual(len(transport.calls), 2)

    def test_rejects_invalid_top_and_external_initial_urls(self):
        connector = self.connector(FakeTransport([]))
        with self.assertRaises(GraphConnectorError):
            connector.list_messages(top=0)
        with self.assertRaises(GraphConnectorError):
            connector.list_all("https://untrusted.example/data")


if __name__ == "__main__":
    unittest.main()
