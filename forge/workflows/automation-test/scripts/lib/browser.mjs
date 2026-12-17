import { spawn } from "node:child_process";
import { chmodSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { applyContextPolicy } from "./policy.mjs";

function throwIfInterrupted(signal) {
    if (signal?.aborted) throw new Error("Manual authentication interrupted");
}

export async function authenticate(scope, browser, runtime, output, input, token, confirmationTimeoutMilliseconds = 300000, signal = undefined) {
    if (!scope.manualAuthentication) return null;
    if (typeof token !== "string" || !token.trim()) throw new Error("Manual authentication confirmation token must be a nonempty string");
    throwIfInterrupted(signal);
    let context;
    let contextClosed = false;
    try {
        context = await runtime.require("@playwright/test").chromium.launchPersistentContext(resolve(output, "browser-profile"), {
            executablePath: browser.executablePath,
            headless: browser.headless === true,
            serviceWorkers: "block",
        });
        throwIfInterrupted(signal);
        let policyError = null;
        await applyContextPolicy(context, scope.baseUrl, failure => { policyError ||= failure; });
        throwIfInterrupted(signal);
        const page = context.pages()[0] ?? await context.newPage();
        throwIfInterrupted(signal);
        await page.goto(scope.baseUrl);
        throwIfInterrupted(signal);
        if (policyError) throw new Error(policyError.message);
        writeFileSync(resolve(output, "awaiting-human.json"), JSON.stringify({
            status: "awaiting-human",
            instructions: scope.manualAuthentication.instructions,
        }, null, 2) + "\n");
        process.stdout.write(`Manual authentication confirmation token: ${token}\n`);
        const lines = createInterface({ input });
        let timer;
        let onAbort;
        let confirmation;
        try {
            const nextLine = (async () => {
                for await (const line of lines) return line;
                return undefined;
            })();
            const timeout = new Promise((_, reject) => {
                timer = setTimeout(() => {
                    lines.close();
                    reject(new Error("Manual authentication confirmation timed out"));
                }, confirmationTimeoutMilliseconds);
            });
            const interruption = new Promise((_, reject) => {
                onAbort = () => {
                    lines.close();
                    input.destroy?.();
                    reject(new Error("Manual authentication interrupted"));
                };
                signal?.addEventListener("abort", onAbort, { once: true });
                if (signal?.aborted) onAbort();
            });
            confirmation = await Promise.race([nextLine, timeout, interruption]);
        } finally {
            clearTimeout(timer);
            if (onAbort) signal?.removeEventListener("abort", onAbort);
            lines.close();
        }
        throwIfInterrupted(signal);
        if (confirmation !== token) throw new Error("Manual authentication was not confirmed");
        if (policyError) throw new Error(policyError.message);
        const storageStatePath = resolve(output, "storage-state.json");
        throwIfInterrupted(signal);
        writeFileSync(storageStatePath, "", { flag: "wx", mode: 0o600 });
        await context.storageState({ path: storageStatePath });
        throwIfInterrupted(signal);
        chmodSync(storageStatePath, 0o600);
        await context.close();
        contextClosed = true;
        throwIfInterrupted(signal);
        if (policyError) throw new Error(policyError.message);
        return { confirmedAt: new Date().toISOString() };
    } finally {
        if (context && !contextClosed) await context.close();
    }
}

export async function runSuite({ runtime, configPath, evidenceDir, storageStatePath, signal = undefined }) {
    const args = ["test", "--config", configPath, "--reporter=json"];
    const env = {
        ...process.env,
        WEAVE_PLAYWRIGHT_MODULE: runtime.modulePath,
        WEAVE_EVIDENCE_DIR: evidenceDir,
        WEAVE_STORAGE_STATE: storageStatePath || "",
    };
    return new Promise((resolvePromise, reject) => {
        const child = spawn(runtime.playwrightPath, args, { env, stdio: ["ignore", "pipe", "pipe"] });
        let stdout = "";
        let stderr = "";
        child.stdout.setEncoding("utf8");
        child.stderr.setEncoding("utf8");
        child.stdout.on("data", chunk => { stdout += chunk; });
        child.stderr.on("data", chunk => { stderr += chunk; });
        const abort = () => { child.kill("SIGTERM"); };
        if (signal?.aborted) abort();
        else signal?.addEventListener("abort", abort, { once: true });
        child.once("error", error => {
            signal?.removeEventListener("abort", abort);
            reject(error);
        });
        child.once("close", status => {
            signal?.removeEventListener("abort", abort);
            if (!stdout) {
                reject(new Error(`Playwright produced no JSON report: ${stderr}`));
                return;
            }
            try {
                resolvePromise({ exit: status ?? 1, report: JSON.parse(stdout), stdout, stderr });
            } catch (error) {
                reject(error);
            }
        });
    });
}
