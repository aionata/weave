import importlib.util
import sys
from pathlib import Path
from urllib.parse import urlencode, urlparse

REST_PATH = Path(__file__).resolve().parents[1] / "rest-connector" / "connector.py"
SPEC = importlib.util.spec_from_file_location("weave_rest_connector", REST_PATH)
REST_MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = REST_MODULE
SPEC.loader.exec_module(REST_MODULE)
RestConnector = REST_MODULE.RestConnector


class GraphConnectorError(ValueError):
    pass


class GraphConnector:
    def __init__(self, token_provider, transport, base_url="https://graph.microsoft.com/v1.0", max_attempts=3, max_pages=10, sleep=None):
        parsed = urlparse(base_url)
        if parsed.scheme != "https" or not parsed.netloc:
            raise GraphConnectorError("Microsoft Graph requires an HTTPS base URL")
        if not isinstance(max_pages, int) or isinstance(max_pages, bool) or max_pages < 1:
            raise GraphConnectorError("max_pages must be a positive integer")
        self.base_url = base_url.rstrip("/")
        self.max_pages = max_pages
        self.rest = RestConnector(self.base_url, token_provider, transport, max_attempts=max_attempts, sleep=sleep or __import__("time").sleep)

    @staticmethod
    def _path(path):
        if not isinstance(path, str) or not path.startswith("/") or path.startswith("//"):
            raise GraphConnectorError("Graph request paths must be relative to the configured base URL")
        parsed = urlparse(path)
        if parsed.scheme or parsed.netloc:
            raise GraphConnectorError("External initial URLs are not allowed")
        return path

    def _next_path(self, next_link):
        if not isinstance(next_link, str):
            raise GraphConnectorError("@odata.nextLink must be a string")
        base = urlparse(self.base_url)
        target = urlparse(next_link)
        if target.scheme != "https" or target.netloc != base.netloc:
            raise GraphConnectorError("Refusing to follow a nextLink outside the configured Graph origin")
        base_path = base.path.rstrip("/")
        if target.path != base_path and not target.path.startswith(base_path + "/"):
            raise GraphConnectorError("Refusing to follow a nextLink outside the configured Graph API version")
        path = target.path[len(base_path):] or "/"
        return path + (f"?{target.query}" if target.query else "")

    def _get(self, path):
        return self.rest.request("GET", self._path(path)).data

    @staticmethod
    def _select(fields):
        if not fields or any(not isinstance(field, str) or not field for field in fields):
            raise GraphConnectorError("select must contain nonempty field names")
        return urlencode({"$select": ",".join(fields)})

    def get_me(self, select=None):
        fields = select or ["id", "displayName", "mail"]
        return self._get(f"/me?{self._select(fields)}")

    def list_messages(self, top=10):
        if not isinstance(top, int) or isinstance(top, bool) or not 1 <= top <= 100:
            raise GraphConnectorError("top must be an integer from 1 to 100")
        query = urlencode({"$top": top, "$select": "id,subject,receivedDateTime"})
        return self._get(f"/me/messages?{query}")

    def list_all(self, path):
        current = self._path(path)
        seen = set()
        items = []
        for _ in range(self.max_pages):
            if current in seen:
                raise GraphConnectorError("Pagination cycle detected")
            seen.add(current)
            payload = self._get(current)
            if not isinstance(payload, dict) or not isinstance(payload.get("value"), list):
                raise GraphConnectorError("Graph collection response must contain a value array")
            items.extend(payload["value"])
            next_link = payload.get("@odata.nextLink")
            if next_link is None:
                return items
            current = self._next_path(next_link)
        raise GraphConnectorError("Pagination exceeded max_pages")
