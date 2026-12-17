import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename, isAbsolute, relative, resolve, sep } from "node:path";
import { consumeProjectWriteHandoff, consumeProjectWriteToken } from "./scope.mjs";
import { applyContextPolicy } from "./policy.mjs";

const CONFIG_FILES = ["playwright.config.ts", "playwright.config.js", "playwright.config.mjs", "playwright.config.cjs"];
const EXECUTOR = `const { expect } = require(process.env.WEAVE_PLAYWRIGHT_MODULE);

async function executeStep(page, step) {
    if (step.action === "goto") await page.goto(step.path);
    else if (step.action === "click") await page.locator(step.selector).click();
    else if (step.action === "fill") await page.locator(step.selector).fill(step.value);
    else if (step.action === "select") await page.locator(step.selector).selectOption(step.value);
    else if (step.action === "wait") await page.waitForTimeout(step.milliseconds);
    else if (step.action === "expectText") await expect(page.locator(step.selector)).toContainText(step.value);
    else if (step.action === "expectVisible") await expect(page.locator(step.selector)).toBeVisible();
    else throw new Error(\`Unsupported action: \${step.action}\`);
}

module.exports = { executeStep };
`;

const POLICY_CJS = `const applyContextPolicy = ${applyContextPolicy.toString()};
module.exports = { applyContextPolicy };
`;

export function detectSuite(projectRoot = process.cwd()) {
    for (const name of CONFIG_FILES) {
        const configPath = resolve(projectRoot, name);
        if (existsSync(configPath)) return { mode: "existing", configPath };
    }
    return { mode: "generated", configPath: null };
}

export function generateSuite(scope, output, modulePath) {
    const testDir = resolve(output, "tests");
    const configPath = resolve(output, "playwright.config.cjs");
    mkdirSync(testDir, { recursive: true });
    const files = [];
    for (const item of scope.cases) {
        const file = resolve(testDir, `${item.id}.spec.cjs`);
        const content = `const { test, expect } = require(process.env.WEAVE_PLAYWRIGHT_MODULE);
const { executeStep } = require("./steps.cjs");
const { applyContextPolicy } = require("./policy.cjs");
const { mkdirSync, writeFileSync } = require("node:fs");
const { resolve } = require("node:path");

test(${JSON.stringify(item.id)}, async ({ page }) => {
    const steps = ${JSON.stringify(item.steps, null, 4)};
    const expected = steps.filter(step => ["expectText", "expectVisible"].includes(step.action))
        .map(step => ({ action: step.action, selector: step.selector, value: step.value }));
    const actual = [];
    const executedSteps = [];
    const consoleErrors = [];
    const pageErrors = [];
    const observeAssertion = async step => {
        if (step.action === "expectText") return { action: step.action, selector: step.selector, value: await page.locator(step.selector).textContent() };
        if (step.action === "expectVisible") return { action: step.action, selector: step.selector, value: await page.locator(step.selector).isVisible() };
        return null;
    };
    const startedAt = new Date().toISOString();
    const started = Date.now();
    let failure = null;
    let policyError = null;
    page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
    page.on("pageerror", error => pageErrors.push(error.message));
    try {
        await applyContextPolicy(page.context(), ${JSON.stringify(scope.baseUrl)}, failure => {
            policyError ||= failure;
            consoleErrors.push(failure.message);
        });
        await page.goto(${JSON.stringify(item.path)});
        for (const step of steps) {
            const executedStep = { ...step, status: "passed" };
            let observed;
            try {
                await executeStep(page, step);
                observed = await observeAssertion(step);
                if (observed) actual.push(observed);
            } catch (error) {
                executedStep.status = "failed";
                executedStep.error = error instanceof Error ? error.message : String(error);
                if (!observed && ["expectText", "expectVisible"].includes(step.action)) {
                    try {
                        observed = await observeAssertion(step);
                        if (observed) actual.push(observed);
                    } catch (observationError) {
                        actual.push({ action: step.action, selector: step.selector, value: null, error: observationError instanceof Error ? observationError.message : String(observationError) });
                    }
                }
                if (observed) observed.error = executedStep.error;
                throw error;
            } finally {
                executedSteps.push(executedStep);
            }
        }
        if (policyError) throw new Error(policyError.message);
    } catch (error) {
        failure = error;
        throw error;
    } finally {
        const directory = resolve(process.env.WEAVE_EVIDENCE_DIR, ${JSON.stringify(item.id)});
        mkdirSync(directory, { recursive: true });
        let screenshot = null;
        let domSnapshot = null;
        let evidenceError = null;
        try {
            await page.screenshot({ path: resolve(directory, "screenshot.png"), fullPage: true });
            screenshot = ${JSON.stringify(`evidence/${item.id}/screenshot.png`)};
        } catch (error) {
            evidenceError = error instanceof Error ? error.message : String(error);
        }
        try {
            writeFileSync(resolve(directory, "dom.html"), await page.content());
            domSnapshot = ${JSON.stringify(`evidence/${item.id}/dom.html`)};
        } catch (error) {
            evidenceError ||= error instanceof Error ? error.message : String(error);
        }
        for (let index = actual.length; index < expected.length; index++) {
            actual.push({ ...expected[index], value: null, status: "not-run" });
        }
        writeFileSync(resolve(directory, "evidence.json"), JSON.stringify({
            schemaVersion: "weave.automation-test.case-evidence/v1",
            expected,
            actual,
            steps: executedSteps,
            consoleErrors,
            pageErrors,
            policyFailure: policyError,
            screenshot,
            domSnapshot,
            startedAt,
            finishedAt: new Date().toISOString(),
            durationMilliseconds: Date.now() - started,
            evidenceError,
        }, null, 2) + "\\n");
        if (policyError && !failure) throw new Error(policyError.message);
        if (evidenceError && !failure) throw new Error("Evidence capture failed: " + evidenceError);
    }
});
`;
        writeFileSync(file, content, { flag: "wx" });
        files.push(file);
    }
    const executorPath = resolve(testDir, "steps.cjs");
    writeFileSync(executorPath, EXECUTOR, { flag: "wx" });
    files.push(executorPath);
    const policyPath = resolve(testDir, "policy.cjs");
    writeFileSync(policyPath, POLICY_CJS, { flag: "wx" });
    files.push(policyPath);
    const config = `process.env.WEAVE_PLAYWRIGHT_MODULE ||= ${JSON.stringify(modulePath)};
module.exports = {
    testDir: ${JSON.stringify(testDir)},
    use: {
        baseURL: ${JSON.stringify(scope.baseUrl)},
        serviceWorkers: "block",
        launchOptions: { executablePath: process.env.CHROMIUM_PATH },
        storageState: process.env.WEAVE_STORAGE_STATE || undefined,
    },
};
`;
    writeFileSync(configPath, config, { flag: "wx" });
    return { configPath, testDir, files };
}

function contained(root, path) {
    const child = relative(root, path);
    return Boolean(child) && child !== ".." && !child.startsWith(`..${sep}`) && !isAbsolute(child);
}

function projectDestinations(files, projectRoot) {
    const root = realpathSync(projectRoot);
    if (!lstatSync(root).isDirectory()) throw new Error("Project root must be an existing directory");
    const testDir = resolve(root, "tests/weave-automation");
    if (!contained(root, testDir)) throw new Error("Project suite destination is outside projectRoot");
    for (const directory of [resolve(root, "tests"), testDir]) {
        const stat = lstatSync(directory, { throwIfNoEntry: false });
        if (stat && (!stat.isDirectory() || stat.isSymbolicLink())) throw new Error("Project suite destination must not be symlinked");
    }
    const destinations = files.map(file => {
        const destination = resolve(testDir, basename(file));
        if (!contained(testDir, destination)) throw new Error("Project suite destination is outside its approved directory");
        const stat = lstatSync(destination, { throwIfNoEntry: false });
        if (stat && (!stat.isFile() || stat.isSymbolicLink())) throw new Error("Project suite destination must not be symlinked");
        return { file, destination };
    });
    return { testDir, destinations };
}

export function writeSuiteToProject(files, projectRoot, token, expectedToken, scopeHash) {
    const { testDir, destinations } = projectDestinations(files, projectRoot);
    if (scopeHash === undefined) consumeProjectWriteToken(token, expectedToken);
    else consumeProjectWriteHandoff(projectRoot, token, scopeHash);
    mkdirSync(testDir, { recursive: true });
    for (const { file, destination } of destinations) {
        writeFileSync(destination, readFileSync(file), { flag: "wx" });
    }
}
