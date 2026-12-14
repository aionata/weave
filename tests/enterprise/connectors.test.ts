import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resolve, join, relative } from "node:path";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, readdirSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { validateCapabilities } from "../../packages/validator/src/validate.js";

const root = resolve(import.meta.dirname, "../../../../..");
const cli = resolve(root, "packages/validator/dist/packages/cli/src/cli.js");
const spec = resolve(root, "examples/enterprise/api-to-reusable-connector/api.json");
const expectedArtifacts = ["01-discovery.md", "02-contract-auth.md", "03-data-mapping.json", "04-implementation.json", "05-reliability.json", "06-contract-tests.json", "07-handover.md", "08-approval.md", "validation.json"];

function snapshot(directory: string): Record<string, string> {
    const result: Record<string, string> = {};
    const visit = (current: string): void => {
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            const path = join(current, entry.name);
            if (entry.isDirectory()) visit(path);
            else if (entry.isFile()) result[relative(directory, path)] = readFileSync(path, "utf8");
        }
    };
    visit(directory);
    return result;
}

function installed(t: TestContext, host: "claude-code" | "codex" | "kimi-code" = "kimi-code") {
    const base = mkdtempSync(join(tmpdir(), "weave-connector-installed-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const target = join(base, "installation");
    const result = spawnSync(process.execPath, [cli, "install", "--host", host, "--target", target, "--id", "weave.enterprise.api-to-reusable-connector", "--yes"], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return { base, target, runner: join(target, "weave/workflows/api-to-reusable-connector/scripts/run-workflow.py") };
}

function run(runner: string, args: string[]): SpawnSyncReturns<string> {
    return spawnSync("python3", [runner, ...args], { encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
}

function outputRoot(t: TestContext): string {
    const directory = mkdtempSync(join(tmpdir(), "weave-connector-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    return directory;
}

test("REST, GraphQL, and Microsoft Graph connector unit tests pass", () => {
    for (const path of ["enterprise/integrations/rest-connector/test_connector.py", "enterprise/integrations/graphql-connector/test_connector.py", "enterprise/integrations/microsoft-graph-connector/test_connector.py"]) {
        const result = spawnSync("python3", ["-B", resolve(root, path)], { encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
        assert.equal(result.status, 0, `${path}: ${result.stderr}`);
    }
});

test("installed connector workflow executes repeatedly on all generated host layouts", t => {
    for (const host of ["claude-code", "codex", "kimi-code"] as const) {
        const fixture = installed(t, host);
        const directory = outputRoot(t);
        const result = run(fixture.runner, ["--spec", spec, "--out", directory]);
        assert.equal(result.status, 0, `${host}: ${result.stderr}`);
        for (const file of expectedArtifacts) assert.ok(readFileSync(join(directory, file), "utf8").length > 0, file);
        const implementation = JSON.parse(readFileSync(join(directory, "04-implementation.json"), "utf8"));
        assert.equal(implementation.providerExecuted, false);
        assert.equal(implementation.externalWrites, false);
        const reliability = JSON.parse(readFileSync(join(directory, "05-reliability.json"), "utf8"));
        assert.equal(reliability.retryAttempts, 2);
        assert.equal(reliability.writeRetries, 0);
        const validation = JSON.parse(readFileSync(join(directory, "validation.json"), "utf8"));
        assert.equal(validation.status, "CONNECTOR_COMPLETE_NOT_PRODUCTION_VERIFIED");
        assert.equal(validation.approval.status, "pending");
        const secondDirectory = outputRoot(t);
        const second = run(fixture.runner, ["--spec", spec, "--out", secondDirectory]);
        assert.equal(second.status, 0, second.stderr);
        assert.deepEqual(JSON.parse(readFileSync(join(secondDirectory, "04-implementation.json"), "utf8")), implementation);
        assert.deepEqual(JSON.parse(readFileSync(join(secondDirectory, "05-reliability.json"), "utf8")), reliability);
    }
});

test("copied installed connector executes after the source checkout becomes unavailable", t => {
    const base = mkdtempSync(join(tmpdir(), "weave-connector-consumer-"));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const sourceCopy = join(base, "source");
    cpSync(root, sourceCopy, { recursive: true, filter: source => ![".git", ".env"].includes(source.split("/").at(-1) ?? "") });
    const copiedCli = join(sourceCopy, "packages/validator/dist/packages/cli/src/cli.js");
    const installedTarget = join(base, "installed");
    const install = spawnSync(process.execPath, [copiedCli, "install", "--host", "kimi-code", "--target", installedTarget, "--id", "weave.enterprise.api-to-reusable-connector", "--yes"], { encoding: "utf8" });
    assert.equal(install.status, 0, install.stderr);
    const consumer = join(base, "consumer");
    cpSync(installedTarget, consumer, { recursive: true });
    const copiedSpec = join(base, "api.json");
    cpSync(spec, copiedSpec);
    const unavailable = join(base, "source-unavailable");
    renameSync(sourceCopy, unavailable);
    try {
        const result = run(join(consumer, "weave/workflows/api-to-reusable-connector/scripts/run-workflow.py"), ["--spec", copiedSpec, "--out", join(base, "output")]);
        assert.equal(result.status, 0, result.stderr);
        const validation = JSON.parse(readFileSync(join(base, "output/validation.json"), "utf8"));
        assert.equal(validation.status, "CONNECTOR_COMPLETE_NOT_PRODUCTION_VERIFIED");
        assert.equal(validation.approval.status, "pending");
    } finally {
        renameSync(unavailable, sourceCopy);
    }
});

test("missing installed connector asset fails before producing output", t => {
    const fixture = installed(t);
    rmSync(join(fixture.target, "weave/integrations/rest-connector/connector.py"));
    const output = outputRoot(t);
    const result = run(fixture.runner, ["--spec", spec, "--out", output]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /rest-connector|connector\.py/);
    assert.match(result.stderr, /required|missing/i);
    assert.deepEqual(snapshot(output), {});
    assert.doesNotMatch(result.stdout, /CONNECTOR_COMPLETE/);
});

test("missing required integration dependency fails before producing output", t => {
    const fixture = installed(t);
    const lockPath = join(fixture.target, ".weave/lock.json");
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    delete lock.capabilities["weave.integration.rest-connector"];
    writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n");
    const output = outputRoot(t);
    const result = run(fixture.runner, ["--spec", spec, "--out", output]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /weave\.integration\.rest-connector/);
    assert.match(result.stderr, /required|missing/i);
    assert.deepEqual(snapshot(output), {});
    assert.doesNotMatch(result.stdout, /CONNECTOR_COMPLETE/);
});

test("connector update preserves its complete selection and assets", t => {
    const fixture = installed(t);
    const before = snapshot(fixture.target);
    const result = spawnSync(process.execPath, [cli, "update", "--host", "kimi-code", "--target", fixture.target, "--yes"], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(snapshot(fixture.target), before);
});

test("validates connector skills, integrations, workflow, and Core dependencies", () => {
    const core = JSON.parse(readFileSync(resolve(root, "core/registry.json"), "utf8")) as { capabilities: { path: string }[] };
    const capabilityPaths = [
        "enterprise/skills/integrations/connector-design",
        "enterprise/skills/integrations/connector-reliability",
        "enterprise/integrations/rest-connector",
        "enterprise/integrations/graphql-connector",
        "enterprise/integrations/microsoft-graph-connector",
        "enterprise/workflows/api-to-reusable-connector",
        ...core.capabilities.map(item => `core/${item.path}`),
    ];
    assert.deepEqual(validateCapabilities({ root, capabilityPaths }), []);
});
