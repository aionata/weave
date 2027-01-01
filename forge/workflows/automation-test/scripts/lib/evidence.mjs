import { lstatSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { isAbsolute, join, posix, relative, resolve, sep, win32 } from "node:path";

function expectedAssertions(scopeCase) {
    return scopeCase.steps
        .filter(step => ["expectText", "expectVisible"].includes(step.action))
        .map(step => ({ action: step.action, selector: step.selector, value: step.value }));
}

function collectResults(suites, results = new Map()) {
    for (const suite of suites ?? []) {
        for (const spec of suite.specs ?? []) {
            const entries = results.get(spec.title) ?? [];
            for (const test of spec.tests ?? []) entries.push(...(test.results ?? []));
            results.set(spec.title, entries);
        }
        collectResults(suite.suites, results);
    }
    return results;
}

function isContained(root, path) {
    const child = relative(root, path);
    return Boolean(child) && child !== ".." && !child.startsWith(`..${sep}`) && !isAbsolute(child);
}

function realCaseDirectory(output, id) {
    try {
        const evidenceDirectory = resolve(output, "evidence");
        const caseDirectory = resolve(evidenceDirectory, id);
        for (const directory of [evidenceDirectory, caseDirectory]) {
            const stat = lstatSync(directory);
            if (!stat.isDirectory() || stat.isSymbolicLink()) return null;
        }
        const realOutput = realpathSync(output);
        const realEvidence = realpathSync(evidenceDirectory);
        const realCase = realpathSync(caseDirectory);
        return isContained(realOutput, realEvidence) && isContained(realEvidence, realCase) ? realCase : null;
    } catch {
        return null;
    }
}

function readEvidence(output, id) {
    const directory = realCaseDirectory(output, id);
    if (!directory) return null;
    try {
        return JSON.parse(readFileSync(join(directory, "evidence.json"), "utf8"));
    } catch {
        return null;
    }
}

function errorMessages(result) {
    return [...(result?.errors ?? []), ...(result?.error ? [result.error] : [])]
        .map(error => error.message ?? String(error));
}

function sanitizeDiagnostic(error, output) {
    let message = (error?.message ?? String(error)).replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, "");
    for (const [path, label] of [
        [resolve(output, "storage-state.json"), "<redacted-session-state>"],
        [resolve(output, "browser-profile"), "<redacted-browser-profile>"],
    ]) message = message.replaceAll(path, label);
    return message;
}

function sanitizeReportValue(value, output) {
    if (typeof value === "string") return sanitizeDiagnostic(value, output);
    if (Array.isArray(value)) return value.map(item => sanitizeReportValue(item, output));
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value)
            .filter(([key]) => key !== "storageState")
            .map(([key, item]) => [key, sanitizeReportValue(item, output)]));
    }
    return value;
}

function validEvidenceMetadata(evidence) {
    const startedAt = Date.parse(evidence?.startedAt);
    const finishedAt = Date.parse(evidence?.finishedAt);
    return evidence?.schemaVersion === "weave.automation-test.case-evidence/v1"
        && typeof evidence?.startedAt === "string" && typeof evidence?.finishedAt === "string"
        && Number.isFinite(startedAt) && Number.isFinite(finishedAt) && startedAt <= finishedAt
        && Number.isFinite(evidence?.durationMilliseconds) && evidence.durationMilliseconds >= 0
        && Array.isArray(evidence?.consoleErrors) && Array.isArray(evidence?.pageErrors)
        && evidence?.evidenceError === null;
}

function evidenceExpectationsMatch(evidence, expected) {
    return Array.isArray(evidence?.expected) && evidence.expected.length === expected.length
        && expected.every((item, index) => evidence.expected[index]?.action === item.action
            && evidence.expected[index]?.selector === item.selector
            && evidence.expected[index]?.value === item.value);
}

function evidenceStepsMatch(evidence, scopeCase) {
    const steps = evidence?.steps;
    return Array.isArray(steps) && steps.length === scopeCase.steps.length
        && scopeCase.steps.every((step, index) => steps[index]?.status === "passed"
            && Object.entries(step).every(([key, value]) => JSON.stringify(steps[index][key]) === JSON.stringify(value)));
}

function actualObservationsMatch(actual, expected) {
    return Array.isArray(actual) && actual.length === expected.length
        && expected.every((item, index) => actual[index]?.action === item.action && actual[index]?.selector === item.selector);
}

function validArtifact(output, id, value) {
    if (typeof value !== "string" || !value.startsWith(`evidence/${id}/`) || value.includes("\\")
        || isAbsolute(value) || win32.isAbsolute(value) || posix.normalize(value) !== value) return null;
    const root = realCaseDirectory(output, id);
    if (!root) return null;
    const path = resolve(output, value);
    if (!isContained(resolve(output, "evidence", id), path)) return null;
    try {
        const stat = lstatSync(path);
        return stat.isFile() && stat.size > 0 && isContained(root, realpathSync(path)) ? value : null;
    } catch {
        return null;
    }
}

function markdownValue(value) {
    return `\`\`\`json\n${JSON.stringify(value, null, 2)}\n\`\`\``;
}

function writeMarkdown(output, validation) {
    const lines = [
        "# Automation test report",
        "",
        `Status: ${validation.passed ? "passed" : "failed"}`,
        "",
        `Scope: \`${validation.scopeHash}\``,
        "",
        `Playwright process exit: ${validation.execution.exit}`,
        "",
    ];
    if (validation.execution.diagnostics.length) {
        lines.push("## Execution diagnostics", "", markdownValue(validation.execution.diagnostics), "");
    }
    lines.push(
        "| Case | Result | Duration (ms) |",
        "| --- | --- | ---: |",
        ...validation.cases.map(item => `| ${item.id} | ${item.passed ? "passed" : "failed"} | ${item.durationMilliseconds} |`),
        "",
    );
    for (const item of validation.cases) {
        lines.push(
            `## ${item.id}`,
            "",
            `Result: **${item.passed ? "passed" : "failed"}**`,
            "",
            `Description: ${item.description}`,
            "",
            `Execution exit: ${item.executionExit}`,
            "",
            `Started: ${item.startedAt ?? "Not recorded"}  `,
            `Finished: ${item.finishedAt ?? "Not recorded"}`,
            "",
            "### Expected",
            "",
            markdownValue(item.expected),
            "",
            "### Actual",
            "",
            markdownValue(item.actual),
            "",
            "### Steps",
            "",
            markdownValue(item.steps),
            "",
            "### Browser errors",
            "",
            markdownValue({ consoleErrors: item.consoleErrors, pageErrors: item.pageErrors }),
            "",
            "### Policy failure",
            "",
            markdownValue(item.policyFailure),
            "",
            "### Evidence",
            "",
            item.screenshot ? `[Screenshot](${item.screenshot})` : "Screenshot: not captured",
            "",
            item.domSnapshot ? `[DOM snapshot](${item.domSnapshot})` : "DOM snapshot: not captured",
            "",
        );
    }
    writeFileSync(join(output, "TEST_REPORT.md"), lines.join("\n"));
}

export function writeReports({ output, scope, analysis, report, authentication, execution = { exit: 0, diagnostics: /** @type {string[]} */ ([]) } }) {
    mkdirSync(output, { recursive: true });
    const diagnostics = [...new Set([
        ...(execution.diagnostics ?? []),
        ...(report?.errors ?? []),
    ].map(error => sanitizeDiagnostic(error, output)))];
    const executionResult = {
        exit: Number.isInteger(execution.exit) ? execution.exit : 1,
        diagnostics,
    };
    const results = collectResults(report?.suites);
    const cases = scope.cases.map(scopeCase => {
        const matches = results.get(scopeCase.id) ?? [];
        const result = matches.length === 1 ? matches[0] : null;
        const evidence = readEvidence(output, scopeCase.id);
        const expected = expectedAssertions(scopeCase);
        const errors = errorMessages(result);
        const actual = evidence?.actual ?? errors.map(error => ({ error }));
        const screenshot = validArtifact(output, scopeCase.id, evidence?.screenshot);
        const domSnapshot = validArtifact(output, scopeCase.id, evidence?.domSnapshot);
        const steps = evidence?.steps ?? scopeCase.steps.map(step => ({ ...step, status: "not-run" }));
        const evidenceComplete = evidence && screenshot && domSnapshot
            && validEvidenceMetadata(evidence)
            && evidenceExpectationsMatch(evidence, expected)
            && evidenceStepsMatch(evidence, scopeCase)
            && actualObservationsMatch(actual, expected)
            && !evidence?.policyFailure;
        return {
            id: scopeCase.id,
            description: scopeCase.description,
            executionExit: executionResult.exit,
            scopeHash: analysis.scopeHash,
            expected,
            actual,
            steps,
            consoleErrors: evidence?.consoleErrors ?? [],
            pageErrors: evidence?.pageErrors ?? [],
            policyFailure: evidence?.policyFailure ?? null,
            screenshot,
            domSnapshot,
            startedAt: evidence?.startedAt ?? result?.startTime ?? null,
            finishedAt: evidence?.finishedAt ?? null,
            durationMilliseconds: evidence?.durationMilliseconds ?? result?.duration ?? 0,
            passed: result?.status === "passed" && Boolean(evidenceComplete),
        };
    });
    const scopedIds = new Set(scope.cases.map(scopeCase => scopeCase.id));
    const exactSpecIds = results.size === scopedIds.size && [...results.keys()].every(id => scopedIds.has(id));
    const passed = executionResult.exit === 0 && diagnostics.length === 0 && exactSpecIds
        && cases.length === scope.cases.length && cases.every(item => item.passed);
    const status = passed ? "AUTOMATION_TEST_COMPLETE_NOT_PRODUCTION_CERTIFIED" : "AUTOMATION_TEST_FAILED";
    const validation = sanitizeReportValue({
        schemaVersion: "weave.workflow.execution/v1",
        workflowId: "automation-test",
        status,
        scopeHash: analysis.scopeHash,
        cases,
        execution: executionResult,
        manualAuthenticationConfirmed: Boolean(authentication),
        productionReadiness: false,
        compatibility: ["claude-code", "codex", "kimi-code"].map(host => ({ host, status: "Untested" })),
        approval: { status: "not-recorded", inferred: false },
    }, output);
    const persistedReport = sanitizeReportValue(report ?? { suites: [], errors: diagnostics.map(message => ({ message })) }, output);
    writeFileSync(join(output, "test-report.json"), JSON.stringify(persistedReport, null, 2) + "\n");
    writeMarkdown(output, { ...validation, passed });
    writeFileSync(join(output, "validation.json"), JSON.stringify(validation, null, 2) + "\n");
    const completionPath = join(output, "RUN_COMPLETE");
    if (passed) writeFileSync(completionPath, status + "\n");
    else rmSync(completionPath, { force: true });
    return { status, passed };
}
