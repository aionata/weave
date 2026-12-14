import unittest

from connector import ConnectorError, FakeTransport, RestConnector


class RestConnectorTest(unittest.TestCase):
    def test_auth_and_data_mapping(self):
        transport = FakeTransport([(200, {"customer": {"id": "C1", "name": "Synthetic"}})])
        connector = RestConnector("https://api.example.test", lambda: "token", transport, sleep=lambda _: None)
        result = connector.request("GET", "/customers/C1")
        mapped = connector.map_record(result.data, {"id": "customer.id", "displayName": "customer.name"})
        self.assertEqual(result.attempts, 1)
        self.assertEqual(mapped, {"id": "C1", "displayName": "Synthetic"})
        self.assertEqual(transport.calls[0]["headers"]["authorization"], "Bearer token")

    def test_retries_only_idempotent_requests(self):
        transport = FakeTransport([(429, {"error": "rate limited"}), (200, {"ok": True})])
        connector = RestConnector("https://api.example.test", None, transport, sleep=lambda _: None)
        result = connector.request("GET", "/items")
        self.assertEqual(result.attempts, 2)
        self.assertEqual(len(transport.calls), 2)

    def test_write_retries_are_not_attempted(self):
        transport = FakeTransport([(500, {"error": "failed"})])
        connector = RestConnector("https://api.example.test", None, transport, sleep=lambda _: None)
        with self.assertRaises(ConnectorError) as raised:
            connector.request("POST", "/items", {"name": "synthetic"}, idempotent=False)
        self.assertEqual(raised.exception.attempts, 1)
        self.assertEqual(len(transport.calls), 1)

    def test_webhook_signature(self):
        payload = b'{"event":"synthetic"}'
        signature = "b1f79a1e1f5a2c4b04d5e19a"
        secret = "test-secret"
        import hashlib, hmac
        signature = hmac.new(secret.encode(), payload, hashlib.sha256).hexdigest()
        self.assertTrue(RestConnector.verify_webhook(payload, signature, secret))
        self.assertFalse(RestConnector.verify_webhook(payload, "invalid", secret))


if __name__ == "__main__":
    unittest.main()
