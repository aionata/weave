class GraphQLConnector:
    def __init__(self, rest_connector):
        self.rest = rest_connector

    def execute(self, query, variables=None, operation_name=None):
        stripped = query.strip()
        if not stripped.startswith(("query", "mutation")):
            raise ValueError("GraphQL operation must start with query or mutation")
        if variables is not None and not isinstance(variables, dict):
            raise TypeError("GraphQL variables must be an object")
        body = {"query": query, "variables": variables or {}}
        if operation_name:
            body["operationName"] = operation_name
        return self.rest.request("POST", "/graphql", body, idempotent=stripped.startswith("query"))
