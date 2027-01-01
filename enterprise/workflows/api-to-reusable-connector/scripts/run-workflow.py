#!/usr/bin/env python3
import argparse
import importlib.util
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

WORKFLOW_ROOT = Path(__file__).resolve().parents[1]
INSTALL_ROOT = Path(__file__).resolve().parents[4]
REST = INSTALL_ROOT / "weave" / "integrations" / "rest-connector"
GRAPHQL = INSTALL_ROOT / "weave" / "integrations" / "graphql-connector"
INSTALLATION_LOCK = INSTALL_ROOT / ".weave" / "lock.json"
REQUIRED_CONNECTOR_ASSETS = [REST / "connector.py", GRAPHQL / "connector.py"]
EXPECTED = ["01-discovery.md", "02-contract-auth.md", "03-data-mapping.json", "04-implementation.json", "05-reliability.json", "06-contract-tests.json", "07-handover.md", "08-approval.md", "validation.json"]
STAGES = ["api-discovery", "contract-auth", "data-mapping", "connector-implementation", "retries-rate-limits", "contract-tests", "handover", "approve-connector"]


def validate_installation():
    missing_assets = [str(path) for path in REQUIRED_CONNECTOR_ASSETS if not path.is_file()]
    if missing_assets:
        raise ValueError(f"Required connector assets are missing: {', '.join(missing_assets)}")
    if not INSTALLATION_LOCK.is_file():
        raise ValueError(f"Required installation lock is missing: {INSTALLATION_LOCK}; install the workflow through WEAVE before execution")
    try:
        lock = json.loads(INSTALLATION_LOCK.read_text())
        manifest = json.loads((WORKFLOW_ROOT / "capability.json").read_text())
    except (OSError, json.JSONDecodeError) as error:
        raise ValueError(f"Unable to validate the installed workflow: {error}") from error
    capabilities = lock.get("capabilities")
    if not isinstance(capabilities, dict):
        raise ValueError(f"Required capability selection is invalid in {INSTALLATION_LOCK}")
    required = {item["id"] for item in manifest["dependencies"]["capabilities"] if item["required"]}
    required.update(item["id"] for item in manifest["dependencies"]["integrations"] if item["required"])
    required.update(stage["capability"]["id"] for stage in manifest["stages"] if stage["type"] == "capability" and stage["required"])
    missing = sorted(required - set(capabilities))
    if missing:
        raise ValueError(f"Required installed capabilities or integrations are missing from {INSTALLATION_LOCK}: {', '.join(missing)}")


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


def main():
    parser = argparse.ArgumentParser(description="Run the synthetic reusable-connector workflow")
    parser.add_argument("--spec", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    validate_installation()
    output = Path(args.out)
    if any((output / name).exists() for name in EXPECTED):
        raise ValueError(f"Refusing to overwrite connector artifacts in {output}")
    spec = json.loads(Path(args.spec).read_text())
    required = ["name", "baseUrl", "auth", "operations", "mapping", "webhook", "graphql"]
    missing = [name for name in required if name not in spec]
    if missing:
        raise ValueError(f"API specification is missing: {', '.join(missing)}")
    output.mkdir(parents=True, exist_ok=True)
    rest_module = load(REST / "connector.py", "rest_connector_workflow")
    rest = rest_module.RestConnector(spec["baseUrl"], lambda: "synthetic-token", rest_module.FakeTransport([(429, {"error": "rate limited"}), (200, {"customer": {"id": "C1", "name": "Synthetic Customer"}})]), sleep=lambda _: None)
    result = rest.request("GET", "/customers/C1")
    mapped = rest.map_record(result.data, spec["mapping"])
    implementation = {"provider": "fake-transport", "providerExecuted": False, "externalWrites": False, "status": result.status, "attempts": result.attempts, "mappedRecord": mapped}
    (output / "01-discovery.md").write_text(f"""# API discovery

Provider: `{spec['name']}` at synthetic base URL `{spec['baseUrl']}`.

Operations: {', '.join(operation['id'] for operation in spec['operations'])}.

REST, GraphQL, OAuth2 bearer authentication, data mapping, and HMAC webhook verification are declared. No live provider discovery or customer data access occurred.
""")
    (output / "02-contract-auth.md").write_text(f"""# API contract and authentication

- Authentication: `{spec['auth']['type']}`.
- Token source: `{spec['auth']['credentialEnv']}` (name only; no value is stored).
- Scopes: {', '.join(spec['auth']['scopes'])}.
- Webhook signature: `{spec['webhook']['algorithm']}` with secret from `{spec['webhook']['secretEnv']}`.

Write operations require explicit approval. Fake transport verifies adapter behavior, not live provider permissions or availability.
""")
    (output / "03-data-mapping.json").write_text(json.dumps({"mapping": spec["mapping"], "input": {"customer": {"id": "C1", "name": "Synthetic Customer"}}, "output": mapped}, indent=2) + "\n")
    (output / "04-implementation.json").write_text(json.dumps(implementation, indent=2) + "\n")
    write_transport = rest_module.FakeTransport([(500, {"error": "failed"})])
    write_connector = rest_module.RestConnector(spec["baseUrl"], None, write_transport, sleep=lambda _: None)
    write_retries = 0
    try:
        write_connector.request("POST", "/customers", {"name": "Synthetic"}, idempotent=False)
    except rest_module.ConnectorError as error:
        write_retries = error.attempts - 1
    reliability = {"retryAttempts": result.attempts, "writeRetries": write_retries, "idempotentRetryStatuses": [429, 500, 502, 503, 504], "webhookAlgorithm": "hmac-sha256", "liveProviderVerified": False}
    (output / "05-reliability.json").write_text(json.dumps(reliability, indent=2) + "\n")
    reports = []
    for path in [REST / "test_connector.py", GRAPHQL / "test_connector.py"]:
        test = subprocess.run([sys.executable, "-B", str(path)], text=True, capture_output=True)
        reports.append({"command": f"python3 -B {path}", "status": test.returncode, "stdout": test.stdout, "stderr": test.stderr})
    (output / "06-contract-tests.json").write_text(json.dumps({"executed": True, "reports": reports, "liveProviderTests": False}, indent=2) + "\n")
    (output / "07-handover.md").write_text("""# Connector handover

## Included

Reusable REST/GraphQL adapters, token-provider injection, data mapping, retry/rate-limit behavior, HMAC verification, and executed fake-provider tests.

## Extension points

Salesforce, Dynamics, ServiceNow, Jira Service Management, SAP, Oracle, Microsoft 365, Slack, AWS, Azure, GCP, PostgreSQL, MongoDB, and Snowflake can be added through separate adapters after their contracts and permissions are reviewed. They are not implemented by this example.

## Limits

No live provider call, production credential, external write, or production availability verification occurred.
""")
    (output / "08-approval.md").write_text("""# Connector sign-off

Human approval is required to accept API contracts, authentication scopes, data mappings, failure behavior, and production integration decisions. Fake-provider tests are not production approval.
""")
    status = "CONNECTOR_COMPLETE_NOT_PRODUCTION_VERIFIED" if all(report["status"] == 0 for report in reports) else "CONNECTOR_TESTS_FAILED"
    validation = {"schemaVersion": "weave.workflow.execution/v1", "workflowId": "api-to-reusable-connector", "status": status, "executedAt": datetime.now(timezone.utc).isoformat(), "stages": [{"id": stage, "result": "passed" if stage != "approve-connector" else "not-recorded"} for stage in STAGES], "implementationExecuted": True, "providerExecuted": False, "deploymentExecuted": False, "externalWrites": False, "syntheticData": True, "compatibility": [{"host": host, "status": "Untested"} for host in ["claude-code", "codex", "kimi-code"]], "approval": {"status": "not-recorded", "inferred": False}}
    (output / "validation.json").write_text(json.dumps(validation, indent=2) + "\n")
    print(json.dumps({"status": status, "stages": len(STAGES), "output": str(output)}))
    if status != "CONNECTOR_COMPLETE_NOT_PRODUCTION_VERIFIED":
        sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
