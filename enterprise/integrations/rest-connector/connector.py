import hashlib
import hmac
import json
import time
from dataclasses import dataclass


class ConnectorError(Exception):
    def __init__(self, status, payload, attempts):
        super().__init__(f"connector request failed with {status} after {attempts} attempt(s)")
        self.status = status
        self.payload = payload
        self.attempts = attempts


@dataclass
class ConnectorResult:
    status: int
    data: object
    attempts: int


class FakeTransport:
    def __init__(self, responses):
        self.responses = list(responses)
        self.calls = []

    def __call__(self, method, url, headers, body):
        self.calls.append({"method": method, "url": url, "headers": headers, "body": body})
        if not self.responses:
            raise AssertionError("No fake response configured")
        return self.responses.pop(0)


class RestConnector:
    def __init__(self, base_url, token_provider, transport, max_attempts=3, min_interval=0, sleep=time.sleep):
        self.base_url = base_url.rstrip("/")
        self.token_provider = token_provider
        self.transport = transport
        self.max_attempts = max_attempts
        self.min_interval = min_interval
        self.sleep = sleep
        self.last_request = None

    def _headers(self):
        headers = {"content-type": "application/json"}
        if self.token_provider:
            headers["authorization"] = f"Bearer {self.token_provider()}"
        return headers

    def request(self, method, path, body=None, idempotent=None):
        method = method.upper()
        idempotent = method in {"GET", "HEAD"} if idempotent is None else idempotent
        attempts = 0
        while True:
            if self.min_interval and self.last_request is not None:
                remaining = self.min_interval - (time.monotonic() - self.last_request)
                if remaining > 0:
                    self.sleep(remaining)
            self.last_request = time.monotonic()
            attempts += 1
            status, payload = self.transport(method, self.base_url + path, self._headers(), body)
            if status in {429, 500, 502, 503, 504} and idempotent and attempts < self.max_attempts:
                self.sleep(0.01 * (2 ** (attempts - 1)))
                continue
            if status >= 400:
                raise ConnectorError(status, payload, attempts)
            return ConnectorResult(status, payload, attempts)

    @staticmethod
    def map_record(record, mapping):
        def value(source):
            current = record
            for part in source.split("."):
                current = current[part]
            return current
        return {target: value(source) for target, source in mapping.items()}

    @staticmethod
    def verify_webhook(payload, signature, secret):
        expected = hmac.new(secret.encode(), payload, hashlib.sha256).hexdigest()
        return hmac.compare_digest(expected, signature)


def json_body(value):
    return json.dumps(value).encode()
