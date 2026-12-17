import { existsSync, realpathSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

function beneath(root, path) {
    const child = relative(root, path);
    return Boolean(child) && child !== ".." && !child.startsWith(`..${sep}`) && !isAbsolute(child);
}

export function resolveRuntime(runtimeRoot) {
    if (!runtimeRoot) throw new Error("WEAVE_RUNTIME_ROOT is required for installed automation-test execution");
    const realRoot = realpathSync(runtimeRoot);
    const manifest = resolve(realRoot, "packages/validator/package.json");
    const realManifest = realpathSync(manifest);
    if (!beneath(realRoot, realManifest)) throw new Error("Validator manifest must remain beneath real WEAVE_RUNTIME_ROOT");
    const localRequire = createRequire(realManifest);
    let modulePath;
    try { modulePath = realpathSync(localRequire.resolve("@playwright/test")); }
    catch { throw new Error(`Missing @playwright/test under ${runtimeRoot}; run npm --prefix packages/validator ci --ignore-scripts`); }
    if (!beneath(realRoot, modulePath)) throw new Error("Playwright module must remain beneath real WEAVE_RUNTIME_ROOT");
    const playwrightPath = resolve(realRoot, "packages/validator/node_modules/.bin/playwright");
    if (!existsSync(playwrightPath)) throw new Error(`Playwright CLI is missing: ${playwrightPath}`);
    if (!beneath(realRoot, realpathSync(playwrightPath))) throw new Error("Playwright CLI must remain beneath real WEAVE_RUNTIME_ROOT");
    return { require: localRequire, playwrightPath, modulePath };
}

export function resolveChromium(explicitPath) {
    const candidates = explicitPath ? [explicitPath] : [process.env.CHROMIUM_PATH,
        "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"].filter(Boolean);
    const executablePath = candidates.find(path => existsSync(path));
    if (!executablePath) throw new Error("Chromium executable not found; set CHROMIUM_PATH");
    const result = spawnSync(executablePath, ["--version"], { encoding: "utf8" });
    if (result.status !== 0) throw new Error(`Chromium is not executable: ${executablePath}`);
    return { executablePath, version: (result.stdout || result.stderr).trim() };
}
