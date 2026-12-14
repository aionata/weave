import importlib.util
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "rest-connector"))

from connector import FakeTransport, RestConnector

spec = importlib.util.spec_from_file_location("graphql_connector_impl", Path(__file__).with_name("connector.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
GraphQLConnector = module.GraphQLConnector


class GraphQLConnectorTest(unittest.TestCase):
    def test_query_contract_and_variables(self):
        transport = FakeTransport([(200, {"data": {"customer": {"id": "C1"}}})])
        rest = RestConnector("https://api.example.test", lambda: "token", transport, sleep=lambda _: None)
        graphql = GraphQLConnector(rest)
        result = graphql.execute("query Customer($id: ID!) { customer(id: $id) { id } }", {"id": "C1"}, "Customer")
        self.assertEqual(result.data["data"]["customer"]["id"], "C1")
        self.assertEqual(transport.calls[0]["body"]["variables"], {"id": "C1"})
        self.assertEqual(transport.calls[0]["body"]["operationName"], "Customer")
        self.assertEqual(transport.calls[0]["headers"]["authorization"], "Bearer token")

    def test_mutation_is_not_idempotent_by_default(self):
        transport = FakeTransport([(200, {"data": {"ok": True}})])
        rest = RestConnector("https://api.example.test", None, transport, sleep=lambda _: None)
        graphql = GraphQLConnector(rest)
        graphql.execute("mutation Create { create { id } }")
        self.assertEqual(transport.calls[0]["method"], "POST")

    def test_invalid_operation_is_rejected(self):
        rest = RestConnector("https://api.example.test", None, FakeTransport([]))
        with self.assertRaises(ValueError):
            GraphQLConnector(rest).execute("subscription { updates }")


if __name__ == "__main__":
    unittest.main()
