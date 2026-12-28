import { randomBytes } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { authenticate, runSuite } from "./lib/browser.mjs";
import { writeReports } from "./lib/evidence.mjs";
import { resolveChromium, resolveRuntime } from "./lib/runtime.mjs";
import { analyseScope, issueProjectWriteHandoff, validateScope } from "./lib/scope.mjs";
import { detectSuite, generateSuite, writeSuiteToProject } from "./lib/suite.mjs";

function parseArguments(args) {
    const options = { headless: false };
    const names = new Map([
        ["--scope", "scope"],
        ["--out", "out"],
        ["--runtime-root", "runtimeRoot"],
        ["--project-root", "projectRoot"],
        ["--approve-project-write", "approveProjectWrite"],
    ]);
    for (let index = 0; index < args.length; index++) {
        const argument = args[index];
        if (argument === "--headless") {
            if (options.headless) throw new Error("Duplicate option: --headless");
            options.headless = true;
            continue;
        }
        const name = names.get(argument);
        if (!name) throw new Error(`Unknown option: ${argument}`);
        if (options[name] !== undefined || !args[index + 1] || args[index + 1].startsWith("--")) {
            throw new Error(`Invalid or duplicate option: ${argument}`);
        }
        options[name] = args[++index];
    }
    for (const name of ["scope", "out", "runtimeRoot"]) {
        if (!options[name]) throw new Error(`Missing required option: --${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`);
    }
    if (options.approveProjectWrite && !options.projectRoot) throw new Error("--approve-project-write requires --project-root");
    return options;
}

function validateOutput(output) {
    if (!existsSync(output)) return;
    const stat = lstatSync(output);
    if (!stat.isDirectory() || stat.isSymbolicLink() || readdirSync(output).length > 0) {
        throw new Error("Output directory must be empty");
    }
}

async function main() {
    let output;
    let cleanup = false;
    let cleanupPromise = null;
    let interrupted = null;
    const abortController = new AbortController();
    const cleanupOutput = () => {
        if (!cleanup) return Promise.resolve();
        cleanupPromise ??= Promise.resolve().then(() => {
            rmSync(resolve(output, "storage-state.json"), { force: true });
            rmSync(resolve(output, "browser-profile"), { recursive: true, force: true });
        });
        return cleanupPromise;
    };
    const signalExit = () => interrupted === "SIGINT" ? 130 : 143;
    const throwIfInterrupted = () => {
        if (abortController.signal.aborted) throw new Error("Workflow interrupted");
    };
    const onSigint = () => {
        interrupted = "SIGINT";
        process.exitCode = 130;
        abortController.abort();
        void cleanupOutput();
    };
    const onSigterm = () => {
        interrupted = "SIGTERM";
        process.exitCode = 143;
        abortController.abort();
        void cleanupOutput();
    };
    process.on("SIGINT", onSigint);
    process.on("SIGTERM", onSigterm);
    try {
        const options = parseArguments(process.argv.slice(2));
        output = resolve(options.out);
        const scope = validateScope(JSON.parse(readFileSync(resolve(options.scope), "utf8")));
        if (scope.manualAuthentication && options.headless) throw new Error("Manual authentication requires visible mode and cannot be combined with --headless");
        validateOutput(output);
        const runtime = resolveRuntime(resolve(options.runtimeRoot));
        const browser = { ...resolveChromium(process.env.CHROMIUM_PATH), headless: options.headless };
        process.env.CHROMIUM_PATH = browser.executablePath;
        const projectRoot = options.projectRoot ? resolve(options.projectRoot) : null;
        const detected = projectRoot ? detectSuite(projectRoot) : { mode: "generated", configPath: null };
        mkdirSync(output, { recursive: true });
        validateOutput(output);
        cleanup = true;
        const analysis = analyseScope(scope, "generated", detected.mode === "existing");
        writeFileSync(resolve(output, "scope-analysis.json"), JSON.stringify(analysis, null, 2) + "\n", { flag: "wx" });
        const generated = generateSuite(scope, output, runtime.modulePath);
        const configPath = generated.configPath;
        const evidenceDir = resolve(output, "evidence");
        mkdirSync(evidenceDir);
        const authentication = await authenticate(
            scope,
            browser,
            runtime,
            output,
            process.stdin,
            randomBytes(16).toString("hex"),
            undefined,
            abortController.signal,
        );
        throwIfInterrupted();
        if (projectRoot && options.approveProjectWrite) {
            writeSuiteToProject(generated.files, projectRoot, options.approveProjectWrite, analysis.projectWriteToken, analysis.scopeHash);
        } else if (projectRoot) {
            issueProjectWriteHandoff(projectRoot, analysis.projectWriteToken, analysis.scopeHash);
        }
        const storageStatePath = authentication ? resolve(output, "storage-state.json") : undefined;
        let result;
        try {
            result = await runSuite({ runtime, configPath, evidenceDir, storageStatePath, signal: abortController.signal });
            throwIfInterrupted();
        } catch (error) {
            const reports = writeReports({
                output,
                scope,
                analysis,
                report: null,
                authentication,
                execution: { exit: 1, diagnostics: [error] },
            });
            process.stdout.write(reports.status + "\n");
            process.exitCode = interrupted ? signalExit() : 1;
            return;
        }
        const reports = writeReports({
            output,
            scope,
            analysis,
            report: result.report,
            authentication,
            execution: { exit: result.exit, diagnostics: [] },
        });
        process.stdout.write(reports.status + "\n");
        process.exitCode = interrupted ? signalExit() : reports.passed ? 0 : 1;
    } catch (error) {
        process.exitCode = interrupted ? signalExit() : 1;
        process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    } finally {
        process.removeListener("SIGINT", onSigint);
        process.removeListener("SIGTERM", onSigterm);
        await cleanupOutput();
    }
}

await main();
