import { createHash, randomBytes } from "node:crypto";
import { chmodSync, lstatSync, mkdirSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, relative, resolve, sep } from "node:path";

const ACTIONS = new Set(["goto", "click", "fill", "select", "wait", "expectText", "expectVisible"]);
const ACTION_FIELDS = {
    goto: new Set(["action", "path"]),
    click: new Set(["action", "selector"]),
    fill: new Set(["action", "selector", "value"]),
    select: new Set(["action", "selector", "value"]),
    wait: new Set(["action", "milliseconds"]),
    expectText: new Set(["action", "selector", "value"]),
    expectVisible: new Set(["action", "selector"]),
};
const SENSITIVE_TEXT = /password|passwd|secret|token|api[_-]?key|credential|mfa|otp|session|storage[_-]?state/i;
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const PROJECT_WRITE_TOKENS = new Set();

function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isLoopback(url) {
    const hostname = url.hostname.toLowerCase();
    return hostname === "localhost" || hostname === "[::1]" || hostname === "::1" || /^127(?:\.\d{1,3}){3}$/.test(hostname);
}

function validatePath(path, baseUrl, label) {
    const absolute = typeof path === "string" && /^https?:\/\//i.test(path);
    if (typeof path !== "string" || (!path.startsWith("/") && !absolute) || path.startsWith("//") || path.includes("\\") || path.includes("..")) throw new Error(`Unsafe ${label}`);
    let resolved;
    try {
        resolved = new URL(path, baseUrl);
    } catch {
        throw new Error(`Unsafe ${label}`);
    }
    if (resolved.username || resolved.password) throw new Error(`Unsafe ${label}: credentials are forbidden`);
    rejectSensitiveText(path, label);
    if (resolved.origin !== baseUrl.origin) throw new Error(`Unsafe ${label}: origin is not approved`);
    if (!isLoopback(resolved)) throw new Error(`Unsafe ${label}: only loopback synthetic apps are allowed`);
}

function whitelist(value, fields, label) {
    for (const key of Object.keys(value)) {
        if (!fields.has(key)) throw new Error(`Unsupported ${label} field: ${key}`);
    }
}

function rejectSensitiveText(value, label) {
    if (SENSITIVE_TEXT.test(value)) throw new Error(`Sensitive ${label} values are forbidden`);
}

export function validateScope(scope) {
    if (!isObject(scope)) throw new Error("Scope must be an object");
    whitelist(scope, new Set(["schemaVersion", "project", "baseUrl", "output", "evidence", "cases", "manualAuthentication"]), "scope");
    if (scope.schemaVersion !== "weave.automation-test.scope/v1") throw new Error("Unsupported scope schemaVersion");
    if (!isObject(scope.output)) throw new Error("Approved output constraints are required");
    whitelist(scope.output, new Set(["approved", "overwrite"]), "output");
    if (scope.output.approved !== true || scope.output.overwrite !== false) throw new Error("Output must be explicitly approved with overwrite set to false");
    if (!isObject(scope.evidence)) throw new Error("Evidence expectations are required");
    whitelist(scope.evidence, new Set(["screenshot", "domSnapshot"]), "evidence");
    if (scope.evidence.screenshot !== true || scope.evidence.domSnapshot !== true) throw new Error("Screenshot and DOM snapshot evidence must be required");
    if (typeof scope.project !== "string" || !scope.project.trim()) throw new Error("Scope project is required");
    rejectSensitiveText(scope.project, "project");
    if (typeof scope.baseUrl !== "string") throw new Error("Scope baseUrl must be a string");
    let url;
    try {
        url = new URL(scope.baseUrl);
    } catch {
        throw new Error("Scope baseUrl must be a valid URL");
    }
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Scope baseUrl must use HTTP or HTTPS");
    if (url.username || url.password) throw new Error("Scope baseUrl credentials are forbidden");
    rejectSensitiveText(scope.baseUrl, "base URL");
    if (!isLoopback(url)) throw new Error("Scope baseUrl must use a loopback synthetic app");
    if (scope.manualAuthentication !== undefined && scope.manualAuthentication !== null) {
        if (!isObject(scope.manualAuthentication) || typeof scope.manualAuthentication.instructions !== "string" || !scope.manualAuthentication.instructions.trim()) {
            throw new Error("Manual authentication instructions must be a nonempty string in an instructions object");
        }
        whitelist(scope.manualAuthentication, new Set(["instructions"]), "manual authentication");
        rejectSensitiveText(scope.manualAuthentication.instructions, "manual authentication instructions");
    }
    if (!Array.isArray(scope.cases) || scope.cases.length === 0) throw new Error("Scope requires at least one case");
    const ids = new Set();
    const cases = scope.cases.map(item => {
        if (!isObject(item)) throw new Error("Case must be an object");
        whitelist(item, new Set(["id", "description", "path", "steps"]), "case");
        if (typeof item.id !== "string" || !ID.test(item.id)) throw new Error("Invalid case id");
        if (ids.has(item.id)) throw new Error(`Duplicate case id: ${item.id}`);
        ids.add(item.id);
        if (typeof item.description !== "string" || !item.description.trim()) throw new Error(`Case description is required: ${item.id}`);
        rejectSensitiveText(item.description, "case description");
        validatePath(item.path, url, `case path: ${item.id}`);
        if (!Array.isArray(item.steps) || item.steps.length === 0) throw new Error(`Case has no steps: ${item.id}`);
        const steps = item.steps.map(step => {
            if (!isObject(step)) throw new Error(`Step must be an object in ${item.id}`);
            if (typeof step.action !== "string" || !ACTIONS.has(step.action)) throw new Error(`Unsupported action in ${item.id}`);
            whitelist(step, ACTION_FIELDS[step.action], `action in ${item.id}`);
            if (step.action === "goto") {
                validatePath(step.path, url, `goto path in ${item.id}`);
                return { action: step.action, path: step.path };
            }
            if (step.action === "wait") {
                if (!Number.isFinite(step.milliseconds) || step.milliseconds < 0 || step.milliseconds > 30000) throw new Error(`Invalid wait in ${item.id}`);
                return { action: step.action, milliseconds: step.milliseconds };
            }
            if (typeof step.selector !== "string" || !step.selector.trim()) throw new Error(`Step selector is required in ${item.id}`);
            rejectSensitiveText(step.selector, `selector in ${item.id}`);
            if (["fill", "select", "expectText"].includes(step.action) && typeof step.value !== "string") throw new Error(`Step value is required in ${item.id}`);
            if (["fill", "select", "expectText"].includes(step.action)) rejectSensitiveText(step.value, `${step.action} value in ${item.id}`);
            return step.action === "click" || step.action === "expectVisible"
                ? { action: step.action, selector: step.selector }
                : { action: step.action, selector: step.selector, value: step.value };
        });
        if (!steps.some(step => ["expectText", "expectVisible"].includes(step.action))) throw new Error(`Case requires an assertion: ${item.id}`);
        return { id: item.id, description: item.description, path: item.path, steps };
    });
    return {
        schemaVersion: scope.schemaVersion,
        project: scope.project,
        baseUrl: scope.baseUrl,
        output: { approved: true, overwrite: false },
        evidence: { screenshot: true, domSnapshot: true },
        cases,
        manualAuthentication: scope.manualAuthentication ? { instructions: scope.manualAuthentication.instructions } : null,
    };
}

function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (isObject(value)) return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
    return value;
}

export function analyseScope(scope, suiteMode, referenceSuiteDetected = false) {
    const serialized = JSON.stringify(canonical(scope));
    const projectWriteToken = randomBytes(16).toString("hex");
    PROJECT_WRITE_TOKENS.add(projectWriteToken);
    return {
        schemaVersion: "weave.automation-test.scope-analysis/v1",
        scopeHash: createHash("sha256").update(serialized).digest("hex"),
        suiteMode,
        referenceSuiteDetected,
        referenceSuiteExecuted: false,
        caseCount: scope.cases.length,
        assertionCount: scope.cases.flatMap(item => item.steps).filter(step => ["expectText", "expectVisible"].includes(step.action)).length,
        manualActions: scope.manualAuthentication ? ["authentication"] : [],
        projectWriteToken,
    };
}

export function consumeProjectWriteToken(token, expectedToken) {
    if (typeof token !== "string" || !token || token !== expectedToken || !PROJECT_WRITE_TOKENS.delete(expectedToken)) {
        throw new Error("Project write approval token is invalid or already consumed");
    }
}

function canonicalProjectRoot(projectRoot) {
    const project = realpathSync(resolve(projectRoot));
    if (!lstatSync(project).isDirectory()) throw new Error("Project root must be an existing directory");
    return project;
}

function approvalStore(projectRoot) {
    const store = resolve(process.env.WEAVE_AUTOMATION_APPROVAL_ROOT || resolve(homedir(), ".weave", "automation-test", "approvals"));
    const project = canonicalProjectRoot(projectRoot);
    const fromProject = relative(project, store);
    if (!fromProject || (!fromProject.startsWith(`..${sep}`) && fromProject !== ".." && !isAbsolute(fromProject))) {
        throw new Error("Approval store must be outside projectRoot; set WEAVE_AUTOMATION_APPROVAL_ROOT");
    }
    return store;
}

function projectWriteHandoffPath(projectRoot, token, scopeHash) {
    if (typeof token !== "string" || !/^[0-9a-f]{32}$/.test(token)
        || typeof scopeHash !== "string" || !/^[0-9a-f]{64}$/.test(scopeHash)) {
        throw new Error("Project write approval token is invalid or already consumed");
    }
    return resolve(approvalStore(projectRoot), `${scopeHash}-${token}.json`);
}

export function issueProjectWriteHandoff(projectRoot, token, scopeHash) {
    if (!PROJECT_WRITE_TOKENS.has(token)) {
        throw new Error("Project write approval token is invalid or already consumed");
    }
    const path = projectWriteHandoffPath(projectRoot, token, scopeHash);
    mkdirSync(approvalStore(projectRoot), { recursive: true, mode: 0o700 });
    chmodSync(approvalStore(projectRoot), 0o700);
    writeFileSync(path, JSON.stringify({
        schemaVersion: "weave.automation-test.project-write-approval/v1",
        scopeHash,
        projectRoot: canonicalProjectRoot(projectRoot),
    }, null, 2) + "\n", { flag: "wx", mode: 0o600 });
}

export function consumeProjectWriteHandoff(projectRoot, token, scopeHash) {
    const path = projectWriteHandoffPath(projectRoot, token, scopeHash);
    let handoff;
    try {
        handoff = JSON.parse(readFileSync(path, "utf8"));
    } catch {
        throw new Error("Project write approval token is invalid or already consumed");
    }
    if (handoff.schemaVersion !== "weave.automation-test.project-write-approval/v1" || handoff.scopeHash !== scopeHash) {
        throw new Error("Project write approval scope hash does not match");
    }
    if (handoff.projectRoot !== canonicalProjectRoot(projectRoot)) throw new Error("Project write approval project root does not match");
    try {
        unlinkSync(path);
    } catch {
        throw new Error("Project write approval token is invalid or already consumed");
    }
}
