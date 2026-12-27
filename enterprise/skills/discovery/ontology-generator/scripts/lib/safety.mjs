export const SENSITIVE_KEY_PARTS = new Set([
    "password", "passwd", "pwd", "secret", "secrets", "token", "tokens", "credential", "credentials",
    "session", "authorization", "cookie", "apikey", "accesskey", "privatekey", "clientsecret",
]);

export const SENSITIVE_VALUE = [
    /(?:password|passwd|pwd|secret|token|credential|session|api[_-]?key|access[_-]?key|authorization)\s*[:=]\s*[^\s,;&]+/i,
    /[?&](?:access[_-]?token|refresh[_-]?token|token|api[_-]?key|key|secret|password|session(?:id)?)=/i,
    /\bBearer\s+[^\s,;&]+/i,
    /[a-z][a-z0-9+.-]*:\/\/[^\s/@]+:[^\s/@]+@/i,
    /-----BEGIN [^-]*PRIVATE KEY-----/i,
];

export function sensitiveKey(key) {
    const separated = key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    const compact = separated.replace(/[^a-z0-9]/g, "");
    return SENSITIVE_KEY_PARTS.has(compact) || [...SENSITIVE_KEY_PARTS].some(part => compact.includes(part));
}

export function inspect(value, path) {
    if (typeof value === "string") {
        if (SENSITIVE_VALUE.some(pattern => pattern.test(value))) {
            throw new Error(`Secret-like content is not allowed at ${path}; remove credentials, session material, tokens, and secrets before running.`);
        }
        return;
    }
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
        value.forEach((item, index) => inspect(item, `${path}[${index}]`));
        return;
    }
    for (const [key, item] of Object.entries(value)) {
        const childPath = `${path}.${key}`;
        if (sensitiveKey(key)) {
            throw new Error(`Secret-like field is not allowed at ${childPath}; remove credentials, session material, tokens, and secrets before running.`);
        }
        inspect(item, childPath);
    }
}

export function assertNoSecrets(input) {
    inspect(input, "$");
}
