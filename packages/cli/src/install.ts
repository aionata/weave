import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { homedir, tmpdir } from "node:os";
import { isDeepStrictEqual } from "node:util";
import { generateAdapter, type Host } from "../../../adapters/shared/generate.js";
import { assertNoSymlinkAncestors } from "../../validator/src/validate.js";

export interface LockFile {
    schemaVersion: "weave.install-lock/v1";
    host: Host;
    installationId?: string;
    capabilities: Record<string, string>;
    ownedFiles: Record<string, string>;
}
interface Installation {
    schemaVersion: "weave.installation/v1";
    installationId: string;
    host: Host;
    activeTransactionId: string | null;
}
interface PlannedFile { path: string; action: "write" | "remove"; afterHash: string | null }
interface TransactionFile extends PlannedFile { existed: boolean; beforeHash: string | null; backupHash: string | null; temporaryPath: string | null }
type Operation = "install" | "update" | "uninstall";
interface Transaction {
    schemaVersion: "weave.install-transaction/v2";
    target: string;
    transactionId: string;
    installationId: string;
    host: Host;
    operation: Operation;
    status: "applying" | "completed";
    outcome?: "applied" | "recovered";
    installationExisted: boolean;
    files: TransactionFile[];
    lockExisted: boolean;
    lockBackupHash: string | null;
    nextLockHash: string | null;
    journalTemporaryPath: string;
    installationTemporaryPath: string;
    lockTemporaryPath: string;
    recordTemporaryPath: string;
}

const hash = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");
const hashContent = (value: string): string => createHash("sha256").update(value).digest("hex");
const filesUnder = (directory: string): string[] => readdirSync(directory, { recursive: true, withFileTypes: true }).filter(item => item.isFile()).map(item => join(item.parentPath, item.name).slice(directory.length + 1).split("\\").join("/")).sort();
const hosts = new Set(["claude-code", "codex", "kimi-code"]);
const isHash = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const serialized = (value: unknown): string => JSON.stringify(value, null, 2) + "\n";

function lstat(path: string): ReturnType<typeof lstatSync> | null {
    try {
        return lstatSync(path);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
    }
}

function safeDestination(target: string, path: string): string {
    if (typeof path !== "string" || !path || path === "." || path.includes("\0") || path.startsWith("~") || isAbsolute(path) || path.split(/[\\/]/).includes("..")) {
        throw new Error(`Unsafe installation path (absolute, traversal, or empty): ${path}`);
    }
    const root = resolve(target);
    assertNoSymlinkAncestors(root);
    const parts = path.split(/[\\/]/);
    let current = root;
    for (let index = 0; index < parts.length; index++) {
        current = join(current, parts[index]);
        const stat = lstat(current);
        if (!stat) continue;
        if (stat.isSymbolicLink()) throw new Error(`Refusing symlink in installation path: ${parts.slice(0, index + 1).join("/")}`);
        if (index < parts.length - 1 && !stat.isDirectory()) throw new Error(`Installation parent is not a directory: ${parts.slice(0, index + 1).join("/")}`);
    }
    const destination = resolve(root, ...parts);
    const remainder = relative(root, destination);
    if (!remainder || remainder === ".." || remainder.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) || isAbsolute(remainder)) throw new Error(`Installation path escapes target: ${path}`);
    return destination;
}

function atomicCopy(source: string, destination: string, temporaryPath?: string, allowExistingTemporary = false): void {
    mkdirSync(dirname(destination), { recursive: true });
    safeDestination(dirname(destination), "placeholder");
    const temporary = temporaryPath ?? `${destination}.weave-${randomUUID()}.tmp`;
    if (temporaryPath && existsSync(temporary) && !allowExistingTemporary) throw new Error(`Unexpected pre-existing transaction temporary file: ${temporaryPath}`);
    if (lstat(temporary)?.isSymbolicLink()) throw new Error("Transaction temporary path is a symlink");
    try {
        copyFileSync(source, temporary);
        safeDestination(dirname(destination), "placeholder");
        renameSync(temporary, destination);
    } finally {
        rmSync(temporary, { force: true });
    }
}

function atomicJson(path: string, value: unknown, temporaryPath?: string): void {
    const temporary = temporaryPath ?? `${path}.weave-${randomUUID()}.tmp`;
    if (temporaryPath && existsSync(temporary)) throw new Error(`Unexpected existing metadata temporary file: ${temporaryPath}`);
    if (lstat(temporary)?.isSymbolicLink()) throw new Error("Metadata temporary path is a symlink");
    try {
        writeFileSync(temporary, serialized(value));
        renameSync(temporary, path);
    } finally {
        rmSync(temporary, { force: true });
    }
}

function isObject(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function exactKeys(value: unknown, keys: string[]): boolean {
    if (!isObject(value)) return false;
    const actual = Object.keys(value).sort();
    return actual.length === keys.length && actual.every((key, index) => key === [...keys].sort()[index]);
}

function validateLock(target: string, value: unknown): LockFile {
    const lock = value as LockFile;
    if (!lock || lock.schemaVersion !== "weave.install-lock/v1" || !hosts.has(lock.host) || !lock.capabilities || typeof lock.capabilities !== "object" || Array.isArray(lock.capabilities) || !lock.ownedFiles || typeof lock.ownedFiles !== "object" || Array.isArray(lock.ownedFiles)) {
        throw new Error("Invalid installation lock schema");
    }
    if (lock.installationId !== undefined && !isUuid(lock.installationId)) throw new Error("Invalid installation identity in lock");
    for (const [id, version] of Object.entries(lock.capabilities)) if (typeof id !== "string" || typeof version !== "string") throw new Error("Invalid installation lock capability entry");
    for (const [path, digest] of Object.entries(lock.ownedFiles)) {
        safeDestination(target, path);
        if (!isHash(digest)) throw new Error(`Invalid installation lock hash for ${path}`);
    }
    if (Object.keys(lock.capabilities).length === 0) throw new Error("Invalid installation lock schema");
    return lock;
}

function readLock(target: string): LockFile | null {
    const path = safeDestination(target, ".weave/lock.json");
    return existsSync(path) ? validateLock(target, JSON.parse(readFileSync(path, "utf8"))) : null;
}

function installationPath(target: string): string {
    return safeDestination(target, ".weave/installation.json");
}

function readInstallation(target: string): Installation | null {
    const path = installationPath(target);
    if (!existsSync(path)) return null;
    if (!lstat(path)?.isFile()) throw new Error("Invalid installation identity file");
    const value = JSON.parse(readFileSync(path, "utf8")) as Installation;
    if (!exactKeys(value, ["schemaVersion", "installationId", "host", "activeTransactionId"]) || value.schemaVersion !== "weave.installation/v1" || !isUuid(value.installationId) || !hosts.has(value.host) || (value.activeTransactionId !== null && !isUuid(value.activeTransactionId))) {
        throw new Error("Invalid installation identity");
    }
    return value;
}

function transactionTemporaries(installationId: string, transactionId: string): Pick<Transaction, "journalTemporaryPath" | "installationTemporaryPath" | "lockTemporaryPath" | "recordTemporaryPath"> {
    return {
        journalTemporaryPath: `.weave/recovery/active.json.weave-${transactionId}.tmp`,
        installationTemporaryPath: `.weave/installation.json.weave-${transactionId}.tmp`,
        lockTemporaryPath: `.weave/lock.json.weave-${transactionId}.tmp`,
        recordTemporaryPath: `transactions/${installationId}/${transactionId}.tmp`,
    };
}

export function ensureInstallation(target: string, host: Host, transactionId: string = randomUUID()): { value: Installation; existed: boolean } {
    const existing = readInstallation(target);
    if (existing) {
        if (existing.host !== host) throw new Error(`Installation belongs to ${existing.host}, not ${host}`);
        return { value: existing, existed: true };
    }
    const value: Installation = { schemaVersion: "weave.installation/v1", installationId: randomUUID(), host, activeTransactionId: null };
    mkdirSync(dirname(installationPath(target)), { recursive: true });
    atomicJson(installationPath(target), value, safeDestination(target, transactionTemporaries(value.installationId, transactionId).installationTemporaryPath));
    return { value, existed: false };
}

function canonicalInstallationPath(target: string): string {
    const absolute = resolve(target);
    assertNoSymlinkAncestors(absolute);
    let existing = absolute;
    while (!lstat(existing)) {
        const parent = dirname(existing);
        if (parent === existing) throw new Error(`Installation has no existing parent: ${absolute}`);
        existing = parent;
    }
    const canonicalExisting = realpathSync(existing);
    const missing = relative(existing, absolute);
    return missing ? resolve(canonicalExisting, missing) : canonicalExisting;
}

function protectedStateRoot(): string {
    if (process.env.WEAVE_STATE_HOME) return resolve(process.env.WEAVE_STATE_HOME);
    if (process.platform === "win32") return resolve(process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local"), "WEAVE");
    if (process.platform === "darwin") return join(homedir(), "Library", "Application Support", "WEAVE");
    return resolve(process.env.XDG_STATE_HOME ?? join(homedir(), ".local", "state"), "weave");
}

function assertProtectedDirectoryChain(root: string, directory: string): void {
    const canonicalRoot = resolve(root);
    const canonicalDirectory = resolve(directory);
    const remainder = relative(canonicalRoot, canonicalDirectory);
    if (isAbsolute(remainder) || remainder === ".." || remainder.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`)) throw new Error("Protected state directory escapes its root");
    const directories = [canonicalRoot, ...remainder.split(/[\\/]/).filter(Boolean).map((_, index, parts) => resolve(canonicalRoot, ...parts.slice(0, index + 1)))];
    for (const path of directories) {
        const stat = lstat(path);
        if (!stat || !stat.isDirectory() || stat.isSymbolicLink()) throw new Error(`Protected state directory is missing or unsafe: ${path}`);
        if (process.getuid && stat.uid !== process.getuid()) throw new Error(`Protected state directory belongs to another user: ${path}`);
        if (process.platform !== "win32" && (Number(stat.mode) & 0o077) !== 0) throw new Error(`Protected state directory permissions are too broad: ${path}`);
    }
}

function assertRecordPermissions(path: string): void {
    const stat = lstat(path);
    if (!stat || !stat.isFile() || stat.isSymbolicLink()) throw new Error("Protected record is missing or invalid");
    if (process.getuid && stat.uid !== process.getuid()) throw new Error("Protected record belongs to another user");
    if (process.platform !== "win32" && (Number(stat.mode) & 0o077) !== 0) throw new Error("Protected record permissions are too broad");
}

function validateProtectedRecordSchema(value: unknown): asserts value is Transaction {
    const keys = ["schemaVersion", "target", "transactionId", "installationId", "host", "operation", "status", "installationExisted", "files", "lockExisted", "lockBackupHash", "nextLockHash", "journalTemporaryPath", "installationTemporaryPath", "lockTemporaryPath", "recordTemporaryPath"];
    if (!isObject(value) || !exactKeys(value, value.outcome === undefined ? keys : [...keys, "outcome"])) throw new Error("Invalid protected transaction schema");
    const transaction = value as unknown as Transaction;
    if (transaction.status === "completed" ? !["applied", "recovered"].includes(transaction.outcome ?? "") : transaction.outcome !== undefined) throw new Error("Invalid protected transaction outcome");
    if (transaction.schemaVersion !== "weave.install-transaction/v2" || typeof transaction.target !== "string" || !transaction.target || !isUuid(transaction.transactionId) || !isUuid(transaction.installationId) || !hosts.has(transaction.host) || !["install", "update", "uninstall"].includes(transaction.operation) || !["applying", "completed"].includes(transaction.status) || typeof transaction.installationExisted !== "boolean" || !Array.isArray(transaction.files) || transaction.files.length === 0 || typeof transaction.lockExisted !== "boolean") throw new Error("Invalid protected transaction identity or operation");
    if ((transaction.operation === "uninstall" && transaction.nextLockHash !== null) || (transaction.operation !== "uninstall" && !isHash(transaction.nextLockHash)) || (transaction.lockExisted && !isHash(transaction.lockBackupHash)) || (!transaction.lockExisted && transaction.lockBackupHash !== null)) throw new Error("Invalid protected lock metadata");
    if (transaction.operation === "install" && (transaction.lockExisted || transaction.files.some(file => file.action !== "write"))) throw new Error("Invalid protected install actions");
    if (transaction.operation === "update" && !transaction.lockExisted) throw new Error("Protected update requires a previous lock");
    if (transaction.operation === "uninstall" && transaction.files.some(file => file.action !== "remove")) throw new Error("Invalid protected uninstall actions");
    const paths = transactionTemporaries(transaction.installationId, transaction.transactionId);
    if (transaction.journalTemporaryPath !== paths.journalTemporaryPath || transaction.installationTemporaryPath !== paths.installationTemporaryPath || transaction.lockTemporaryPath !== paths.lockTemporaryPath || transaction.recordTemporaryPath !== paths.recordTemporaryPath) throw new Error("Invalid protected temporary identities");
    const seen = new Set<string>();
    for (const file of transaction.files) {
        if (!exactKeys(file, ["path", "action", "afterHash", "existed", "beforeHash", "backupHash", "temporaryPath"]) || typeof file.path !== "string" || !file.path || isAbsolute(file.path) || file.path.split(/[\\/]/).includes("..") || !["write", "remove"].includes(file.action) || typeof file.existed !== "boolean" || seen.has(file.path) || typeof file.temporaryPath !== "string") throw new Error("Invalid protected file entry");
        seen.add(file.path);
        if (!managedPath(transaction.host, file.path) || !file.temporaryPath.startsWith(`${file.path}.weave-`) || !file.temporaryPath.endsWith(".tmp") || !isUuid(file.temporaryPath.slice(file.path.length + 7, -4))) throw new Error("Invalid protected managed path");
        if (file.action === "write" && !isHash(file.afterHash)) throw new Error("Invalid protected output hash");
        if (file.action === "remove" && file.afterHash !== null) throw new Error("Invalid protected removal hash");
        if (file.existed && (!isHash(file.beforeHash) || !isHash(file.backupHash))) throw new Error("Invalid protected backup metadata");
        if (!file.existed && (file.beforeHash !== null || file.backupHash !== null)) throw new Error("Invalid protected new-file metadata");
        if (file.action === "remove" && !file.existed) throw new Error("Invalid protected removal state");
    }
}

function transactionRecordPath(target: string, transaction: Pick<Transaction, "installationId" | "transactionId">): string {
    const root = protectedStateRoot();
    const path = resolve(root, "transactions", transaction.installationId, `${transaction.transactionId}.json`);
    const relativePath = relative(root, path);
    if (!relativePath || relativePath.startsWith("..") || isAbsolute(relativePath)) throw new Error("Invalid protected transaction path");
    const fromTarget = relative(resolve(target), path);
    if (!fromTarget.startsWith("..") && !isAbsolute(fromTarget)) throw new Error("Protected transaction state must be outside the installation target");
    return path;
}

function protectedRecordTemporaryPath(transaction: Transaction): string {
    if (transaction.recordTemporaryPath !== transactionTemporaries(transaction.installationId, transaction.transactionId).recordTemporaryPath) throw new Error("Invalid protected-record temporary identity");
    const root = protectedStateRoot();
    const path = resolve(root, transaction.recordTemporaryPath);
    const remainder = relative(root, path);
    if (remainder.startsWith("..") || isAbsolute(remainder)) throw new Error("Protected-record temporary path escapes its state root");
    assertNoSymlinkAncestors(path);
    return path;
}

function validateProtectedRecordTemporary(transaction: Transaction, mainRecord?: Transaction): void {
    const path = protectedRecordTemporaryPath(transaction);
    const stat = lstat(path);
    if (!stat) return;
    assertProtectedDirectoryChain(protectedStateRoot(), dirname(path));
    assertRecordPermissions(path);
    const source = mainRecord ?? transaction;
    const { outcome: _outcome, ...plan } = source;
    const allowed = mainRecord?.status === "completed" ? [hashContent(serialized(mainRecord))] : ["applying", "completed"].flatMap(status => [undefined, "applied", "recovered"].map(outcome => hashContent(serialized(outcome ? { ...plan, status, outcome } : { ...plan, status }))));
    if (!allowed.includes(hash(path))) throw new Error(mainRecord?.status === "completed" ? "Protected-record temporary content conflicts with the main record; preserve it for manual cleanup" : "Protected-record temporary content is not recognized; preserve it for manual cleanup");
}

function writeTransactionRecord(target: string, transaction: Transaction, replace = false): void {
    const path = transactionRecordPath(target, transaction);
    if (!replace && existsSync(path)) throw new Error("A protected transaction record already exists");
    assertNoSymlinkAncestors(path);
    mkdirSync(protectedStateRoot(), { recursive: true, mode: 0o700 });
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    assertProtectedDirectoryChain(protectedStateRoot(), dirname(path));
    const temporary = protectedRecordTemporaryPath(transaction);
    validateProtectedRecordTemporary(transaction);
    rmSync(temporary, { force: true });
    try {
        writeFileSync(temporary, serialized(transaction), { flag: "wx", mode: 0o600 });
        chmodSync(temporary, 0o600);
        renameSync(temporary, path);
    } finally {
        rmSync(temporary, { force: true });
    }
}

function readTransactionRecord(target: string, transaction: Pick<Transaction, "installationId" | "transactionId">, requireTarget = true): Transaction {
    const path = transactionRecordPath(target, transaction);
    assertNoSymlinkAncestors(path);
    const stat = lstat(path);
    if (!stat || !stat.isFile() || stat.isSymbolicLink()) throw new Error("Protected transaction record is missing or invalid; manual recovery is required");
    assertProtectedDirectoryChain(protectedStateRoot(), dirname(path));
    assertRecordPermissions(path);
    const value = JSON.parse(readFileSync(path, "utf8")) as unknown;
    validateProtectedRecordSchema(value);
    if (value.installationId !== transaction.installationId || value.transactionId !== transaction.transactionId) throw new Error("Protected transaction identity does not match its record path");
    if (requireTarget && canonicalInstallationPath(value.target) !== canonicalInstallationPath(target)) throw new Error("Protected transaction belongs to another installation");
    return value;
}

function deleteTransactionRecord(target: string, transaction: Transaction): void {
    const path = transactionRecordPath(target, transaction);
    const temporary = protectedRecordTemporaryPath(transaction);
    const mainRecord = existsSync(path) ? readTransactionRecord(target, transaction) : undefined;
    validateProtectedRecordTemporary(transaction, mainRecord);
    rmSync(temporary, { force: true });
    if (mainRecord) rmSync(path);
}

interface InstallationLock { schemaVersion: "weave.transaction-lock/v1"; lockId: string; target: string; pid: number; createdAt: string }

function installationLockPath(target: string): string {
    const canonicalTarget = canonicalInstallationPath(target);
    const root = protectedStateRoot();
    const path = resolve(root, "locks", `${hashContent(canonicalTarget)}.json`);
    const legacyPath = resolve(root, "locks", `${hashContent(resolve(target))}.json`);
    if (legacyPath !== path && existsSync(legacyPath)) throw new Error("Legacy lexical installation lock requires manual review");
    assertNoSymlinkAncestors(path);
    const fromTarget = relative(canonicalTarget, path);
    if (!fromTarget.startsWith("..") && !isAbsolute(fromTarget)) throw new Error("Installation lock must be outside the target");
    return path;
}

function readInstallationLock(path: string): InstallationLock {
    assertRecordPermissions(path);
    const value = JSON.parse(readFileSync(path, "utf8")) as InstallationLock;
    if (!exactKeys(value, ["schemaVersion", "lockId", "target", "pid", "createdAt"]) || value.schemaVersion !== "weave.transaction-lock/v1" || !isUuid(value.lockId) || typeof value.target !== "string" || !value.target || !Number.isInteger(value.pid) || value.pid < 1 || typeof value.createdAt !== "string") throw new Error("Invalid installation lock");
    return value;
}

function acquireInstallationLock(target: string): InstallationLock {
    const path = installationLockPath(target);
    mkdirSync(protectedStateRoot(), { recursive: true, mode: 0o700 });
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    assertProtectedDirectoryChain(protectedStateRoot(), dirname(path));
    let staleQuarantine: string | null = null;
    if (existsSync(path)) {
        const existing = readInstallationLock(path);
        if (canonicalInstallationPath(existing.target) !== canonicalInstallationPath(target)) throw new Error("Installation lock target mismatch");
        let alive = true;
        try {
            process.kill(existing.pid, 0);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ESRCH") alive = false;
        }
        if (alive) throw new Error(`Installation is locked by running process ${existing.pid}`);
        const current = readInstallationLock(path);
        if (current.lockId !== existing.lockId) throw new Error("Stale lock changed during takeover; preserving it for review");
        staleQuarantine = `${path}.stale-${randomUUID()}`;
        renameSync(path, staleQuarantine);
    }
    const lock: InstallationLock = { schemaVersion: "weave.transaction-lock/v1", lockId: randomUUID(), target: canonicalInstallationPath(target), pid: process.pid, createdAt: new Date().toISOString() };
    try {
        writeFileSync(path, serialized(lock), { flag: "wx", mode: 0o600 });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Error("Another installation operation acquired the lock first");
        throw error;
    } finally {
        if (staleQuarantine) rmSync(staleQuarantine, { force: true });
    }
    return lock;
}

function releaseInstallationLock(lock: InstallationLock): void {
    const path = installationLockPath(lock.target);
    assertProtectedDirectoryChain(protectedStateRoot(), dirname(path));
    const current = readInstallationLock(path);
    if (current.lockId !== lock.lockId) throw new Error("Installation lock ownership changed; preserving it for review");
    rmSync(path);
}

function withInstallationLock<T>(target: string, operation: (canonicalTarget: string) => T): T {
    const canonicalTarget = canonicalInstallationPath(target);
    const lock = acquireInstallationLock(target);
    try {
        return operation(canonicalTarget);
    } finally {
        releaseInstallationLock(lock);
    }
}

function verifyOwned(target: string, lock: LockFile): void {
    for (const [path, expected] of Object.entries(lock.ownedFiles)) {
        const actual = safeDestination(target, path);
        if (!existsSync(actual) || !lstat(actual)?.isFile() || hash(actual) !== expected) throw new Error(`Installed file is modified or missing: ${path}; restore it or remove it manually after review`);
    }
}

function recoveryPath(target: string): string {
    return safeDestination(target, ".weave/recovery");
}

function activeTransactionPath(target: string): string {
    return safeDestination(target, ".weave/recovery/active.json");
}

function hasActiveTransaction(target: string): boolean {
    return existsSync(activeTransactionPath(target));
}

function managedPath(host: Host, path: string): boolean {
    const normalized = path.split("\\").join("/");
    if (["LICENSE", "THIRD_PARTY_NOTICES.md", "compatibility.json", "weave-generation.json"].includes(normalized)) return true;
    if (normalized.startsWith("weave/workflows/") || normalized.startsWith("weave/integrations/")) return true;
    if (host === "claude-code") return normalized.startsWith("skills/") || normalized.startsWith("agents/") || normalized === ".claude-plugin/plugin.json";
    if (host === "codex") return normalized.startsWith(".agents/skills/") || normalized.startsWith("weave/agent-fallbacks/") || normalized === ".codex-plugin/plugin.json";
    return normalized.startsWith(".kimi-code/skills/") || normalized.startsWith(".kimi-code/agents/");
}

function currentFileHash(path: string): string | null {
    const stat = lstat(path);
    if (!stat) return null;
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`Unexpected recovery destination type: ${path}`);
    return hash(path);
}

function validateCurrentFile(target: string, file: TransactionFile): void {
    const current = currentFileHash(safeDestination(target, file.path));
    if (file.action === "write" && file.existed && (current === null || (current !== file.beforeHash && current !== file.afterHash))) {
        throw new Error(`Recovery destination changed unexpectedly: ${file.path}`);
    }
    if (file.action === "write" && !file.existed && current !== null && current !== file.afterHash) {
        throw new Error(`Refusing to delete an unrecognized file: ${file.path}`);
    }
    if (file.action === "remove" && current !== null && current !== file.beforeHash) {
        throw new Error(`Recovery removal destination changed unexpectedly: ${file.path}`);
    }
}

function validateBackup(target: string, file: TransactionFile): void {
    if (!file.existed) return;
    const backup = safeDestination(target, `.weave/recovery/files/${file.path}`);
    if (!lstat(backup)?.isFile() || lstat(backup)?.isSymbolicLink() || hash(backup) !== file.backupHash) throw new Error(`Recovery backup integrity failed for ${file.path}`);
}

function validateTransaction(target: string, expectedHost: Host): Transaction {
    const active = activeTransactionPath(target);
    if (!lstat(active)?.isFile() || lstat(active)?.isSymbolicLink()) throw new Error("Invalid interrupted-installation journal; preserve it for manual review");
    const value = JSON.parse(readFileSync(active, "utf8")) as Transaction;
    const keys = ["schemaVersion", "target", "transactionId", "installationId", "host", "operation", "status", "installationExisted", "files", "lockExisted", "lockBackupHash", "nextLockHash", "journalTemporaryPath", "installationTemporaryPath", "lockTemporaryPath", "recordTemporaryPath"];
    if (!exactKeys(value, keys) || value.schemaVersion !== "weave.install-transaction/v2" || !isUuid(value.transactionId) || !isUuid(value.installationId) || typeof value.target !== "string" || value.target !== canonicalInstallationPath(target) || !hosts.has(value.host) || value.host !== expectedHost || !["install", "update", "uninstall"].includes(value.operation) || value.status !== "applying" || typeof value.installationExisted !== "boolean" || !Array.isArray(value.files) || value.files.length === 0 || typeof value.lockExisted !== "boolean") {
        throw new Error("Invalid interrupted-installation journal; preserve it for manual review");
    }
    const installation = readInstallation(target);
    if (!installation || installation.installationId !== value.installationId || installation.host !== value.host || ![value.transactionId, null].includes(installation.activeTransactionId)) {
        throw new Error("Recovery journal does not belong to this installation or active transaction");
    }
    if ((value.operation === "uninstall" && value.nextLockHash !== null) || (value.operation !== "uninstall" && !isHash(value.nextLockHash)) || (value.lockExisted && !isHash(value.lockBackupHash)) || (!value.lockExisted && value.lockBackupHash !== null)) {
        throw new Error("Invalid recovery lock metadata");
    }
    if (value.operation === "install" && (value.lockExisted || value.files.some(file => file.action !== "write"))) throw new Error("Install recovery can only write new installation content");
    if (value.operation === "update" && !value.lockExisted) throw new Error("Update recovery requires a previous installation lock");
    if (value.operation === "uninstall" && value.files.some(file => file.action !== "remove")) throw new Error("Uninstall recovery can only remove managed content");
    const seen = new Set<string>();
    for (const file of value.files) {
        const fileKeys = ["path", "action", "afterHash", "existed", "beforeHash", "backupHash", "temporaryPath"];
        if (!exactKeys(file, fileKeys) || typeof file.path !== "string" || !["write", "remove"].includes(file.action) || typeof file.existed !== "boolean" || seen.has(file.path)) throw new Error("Invalid or ambiguous recovery file entry");
        seen.add(file.path);
        safeDestination(target, file.path);
        if (!managedPath(value.host, file.path)) throw new Error(`Recovery path is outside managed host content: ${file.path}`);
        if (file.action === "write" && !isHash(file.afterHash)) throw new Error("Invalid recovery output hash");
        if (file.action === "remove" && file.afterHash !== null) throw new Error("Ambiguous recovery removal entry");
        if (file.existed && (!isHash(file.beforeHash) || !isHash(file.backupHash))) throw new Error("Missing recovery backup identity");
        if (!file.existed && (file.beforeHash !== null || file.backupHash !== null)) throw new Error("Unexpected backup for a new file");
        if (file.action === "remove" && !file.existed) throw new Error("Cannot remove a file that did not exist");
        validateBackup(target, file);
        validateCurrentFile(target, file);
    }
    const lockBackup = safeDestination(target, ".weave/recovery/lock.json");
    if (value.lockExisted) {
        if (!lstat(lockBackup)?.isFile() || lstat(lockBackup)?.isSymbolicLink() || hash(lockBackup) !== value.lockBackupHash) throw new Error("Recovery installation lock backup integrity failed");
        const previous = validateLock(target, JSON.parse(readFileSync(lockBackup, "utf8")));
        if (previous.host !== value.host || (previous.installationId && previous.installationId !== value.installationId)) throw new Error("Recovery lock belongs to another installation");
        for (const file of value.files) {
            const ownedHash = previous.ownedFiles[file.path];
            if (file.existed && ownedHash !== file.beforeHash) throw new Error(`Recovery file was not owned by the original installation: ${file.path}`);
            if (!file.existed && ownedHash) throw new Error(`Recovery incorrectly marks an owned file as new: ${file.path}`);
        }
    } else if (existsSync(lockBackup)) throw new Error("Unexpected recovery lock backup");
    const currentLock = currentFileHash(safeDestination(target, ".weave/lock.json"));
    if (value.operation === "uninstall" && currentLock !== null && currentLock !== value.lockBackupHash) throw new Error("Current installation lock changed unexpectedly");
    if (value.operation !== "uninstall" && value.lockExisted && (currentLock === null || (currentLock !== value.lockBackupHash && currentLock !== value.nextLockHash))) throw new Error("Current installation lock changed unexpectedly");
    if (value.operation !== "uninstall" && !value.lockExisted && currentLock !== null && currentLock !== value.nextLockHash) throw new Error("Current installation lock is not recognized");
    const protectedRecord = readTransactionRecord(target, value);
    if (protectedRecord.status !== "completed" && installation.activeTransactionId !== value.transactionId) throw new Error("Applying transaction lost its active installation identity");
    const { outcome: _outcome, ...protectedPlan } = protectedRecord;
    if (!isDeepStrictEqual(value, { ...protectedPlan, status: "applying" })) throw new Error("Recovery journal differs from the protected original transaction; manual recovery is required");
    validateTransactionTemporaries(target, value, installation, protectedRecord);
    return value;
}

function validateTemporary(target: string, file: TransactionFile): void {
    if (!file.temporaryPath || !file.temporaryPath.startsWith(`${file.path}.weave-`) || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.tmp$/i.test(file.temporaryPath.slice(file.path.length + 7))) throw new Error("Invalid transaction temporary path");
    const temporary = safeDestination(target, file.temporaryPath);
    const stat = lstat(temporary);
    if (!stat) return;
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`Transaction temporary path is not a regular file: ${file.temporaryPath}`);
    const current = hash(temporary);
    const allowed = file.existed ? [file.beforeHash, file.afterHash] : [file.afterHash];
    if (!allowed.includes(current)) throw new Error(`Temporary file content is not recognized: ${file.temporaryPath}; preserve it for manual cleanup`);
}

function validateMetadataTemporaries(target: string, transaction: Transaction, installation: Installation): void {
    const paths = transactionTemporaries(transaction.installationId, transaction.transactionId);
    if (transaction.journalTemporaryPath !== paths.journalTemporaryPath || transaction.installationTemporaryPath !== paths.installationTemporaryPath || transaction.lockTemporaryPath !== paths.lockTemporaryPath) throw new Error("Invalid metadata temporary identity");
    const { outcome: _outcome, ...plan } = transaction;
    const checks = [
        { path: transaction.journalTemporaryPath, hashes: [hashContent(serialized({ ...plan, status: "applying" }))] },
        { path: transaction.installationTemporaryPath, hashes: [transaction.transactionId, null].map(activeTransactionId => hashContent(serialized({ ...installation, activeTransactionId }))) },
        { path: transaction.lockTemporaryPath, hashes: [transaction.lockBackupHash, transaction.nextLockHash].filter(isHash) },
    ];
    for (const check of checks) {
        const path = safeDestination(target, check.path);
        const stat = lstat(path);
        if (!stat) continue;
        if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`Metadata temporary path is not a regular file: ${check.path}`);
        if (!check.hashes.includes(hash(path))) throw new Error(`Metadata temporary content is not recognized: ${check.path}; preserve it for manual cleanup`);
    }
}

function validateTransactionTemporaries(target: string, transaction: Transaction, installation: Installation | null, mainRecord?: Transaction): void {
    for (const file of transaction.files) validateTemporary(target, file);
    validateMetadataTemporaries(target, transaction, installation ?? { schemaVersion: "weave.installation/v1", installationId: transaction.installationId, host: transaction.host, activeTransactionId: transaction.transactionId });
    validateProtectedRecordTemporary(transaction, mainRecord);
}

function cleanupMetadataTemporaries(target: string, transaction: Transaction, installation: Installation): void {
    validateMetadataTemporaries(target, transaction, installation);
    for (const path of [transaction.journalTemporaryPath, transaction.installationTemporaryPath, transaction.lockTemporaryPath]) rmSync(safeDestination(target, path), { force: true });
}

function cleanupAtomicTemporary(target: string, file: TransactionFile): void {
    if (!file.temporaryPath) return;
    validateTemporary(target, file);
    rmSync(safeDestination(target, file.temporaryPath), { force: true });
}

function recoveryPlan(transaction: Transaction, approve: boolean): Record<string, unknown> {
    return {
        dryRun: !approve,
        recovered: approve,
        recoveryRequired: true,
        host: transaction.host,
        transactionId: transaction.transactionId,
        installationId: transaction.installationId,
        files: transaction.files.map(file => ({ path: file.path, action: file.existed ? "restore-original" : "delete-generated" })),
        lock: transaction.lockExisted ? "restore-original" : "remove-generated",
        temporaryArtifacts: "Remove only WEAVE atomic-write temporary files associated with recorded paths",
    };
}

function verifyTransactionState(target: string, transaction: Transaction, mode: "applied" | "recovered", options: { recoveryArtifactsRemoved?: boolean; allowFinalizedIdentity?: boolean } = {}): void {
    for (const file of transaction.files) {
        const current = currentFileHash(safeDestination(target, file.path));
        const expected = mode === "recovered" ? (file.existed ? file.beforeHash : null) : (file.action === "write" ? file.afterHash : null);
        if (current !== expected) throw new Error(`${mode === "applied" ? "Applied" : "Recovered"} state verification failed: ${file.path}`);
        if (existsSync(recoveryPath(target)) || !options.recoveryArtifactsRemoved) validateBackup(target, file);
        if (file.temporaryPath && existsSync(safeDestination(target, file.temporaryPath))) throw new Error(`Owned temporary remains after recovery: ${file.temporaryPath}`);
    }
    const currentLock = currentFileHash(safeDestination(target, ".weave/lock.json"));
    const expectedLock = mode === "recovered" ? (transaction.lockExisted ? transaction.lockBackupHash : null) : transaction.nextLockHash;
    if (currentLock !== expectedLock) throw new Error("Final installation lock verification failed");
    const installation = readInstallation(target);
    if (options.allowFinalizedIdentity) {
        const identityRequired = mode === "applied" ? transaction.operation !== "uninstall" : transaction.installationExisted;
        if (identityRequired && !installation) throw new Error("Final installation identity is missing");
        if (installation && (installation.installationId !== transaction.installationId || installation.host !== transaction.host || ![transaction.transactionId, null].includes(installation.activeTransactionId))) throw new Error("Final installation identity is inconsistent");
    } else if (!installation || installation.activeTransactionId !== transaction.transactionId || installation.installationId !== transaction.installationId || installation.host !== transaction.host) throw new Error("Recovered installation identity verification failed");
    validateMetadataTemporaries(target, transaction, installation ?? { schemaVersion: "weave.installation/v1", installationId: transaction.installationId, host: transaction.host, activeTransactionId: transaction.transactionId });
}

function finalizeVerifiedTransaction(target: string, transaction: Transaction, outcome: "applied" | "recovered", removeJournal: boolean): void {
    const installation = readInstallation(target);
    const identityRequired = outcome === "applied" ? transaction.operation !== "uninstall" : transaction.installationExisted;
    if (identityRequired && !installation) throw new Error("Final installation identity is missing");
    const mainRecord = readTransactionRecord(target, transaction);
    validateTransactionTemporaries(target, transaction, installation, mainRecord);
    const temporaryIdentity = installation ?? { schemaVersion: "weave.installation/v1" as const, installationId: transaction.installationId, host: transaction.host, activeTransactionId: transaction.transactionId };
    cleanupMetadataTemporaries(target, transaction, temporaryIdentity);
    if (identityRequired) atomicJson(installationPath(target), { ...installation!, activeTransactionId: null }, safeDestination(target, transaction.installationTemporaryPath));
    else rmSync(installationPath(target), { force: true });
    if (removeJournal) rmSync(recoveryPath(target), { recursive: true });
    deleteTransactionRecord(target, transaction);
}

function jsonParserDiagnostic(error: SyntaxError): string {
    const position = error.message.match(/position \d+/)?.[0];
    const location = error.message.match(/line \d+ column \d+/)?.[0];
    const kind = error.message.includes("Unexpected end") ? "unexpected end of input" : "unexpected token or invalid syntax";
    return `Invalid JSON: ${kind}${position ? `, ${position}` : ""}${location ? `, ${location}` : ""}`;
}

function protectedArtifactReviewError(path: string, cause: string): Error {
    return new Error(`Protected artifact ${path} has been preserved and requires manual review. Inspect trusted transaction history and actual filesystem state; do not use artifact contents as recovery authorization. Cause: ${cause}`);
}

function findJournalLessTransaction(target: string, host: Host, activeTransaction?: Transaction): Transaction | null {
    const root = join(protectedStateRoot(), "transactions");
    if (!existsSync(root)) return null;
    const matches: Transaction[] = [];
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
        const extension = entry.name.endsWith(".json") ? ".json" : entry.name.endsWith(".tmp") ? ".tmp" : null;
        if (!extension) continue;
        const path = join(entry.parentPath, entry.name);
        if (entry.isSymbolicLink()) {
            if (extension === ".tmp") throw protectedArtifactReviewError(path, "the protected temporary is a symlink");
            throw new Error("Protected transaction record contains a symlink");
        }
        if (!entry.isFile()) continue;
        const parts = relative(root, path).split(/[\\/]/);
        if (parts.length !== 2) continue;
        const installationId = parts[0];
        const transactionId = parts[1].slice(0, -extension.length);
        if (extension === ".json" && activeTransaction && installationId === activeTransaction.installationId && transactionId === activeTransaction.transactionId) continue;
        let transaction: Transaction;
        if (extension === ".json") {
            transaction = readTransactionRecord(target, { installationId, transactionId }, false);
        } else {
            try {
                if (!isUuid(installationId) || !isUuid(transactionId)) throw new Error("ambiguous transaction UUID layout");
                assertNoSymlinkAncestors(path);
                assertProtectedDirectoryChain(protectedStateRoot(), dirname(path));
                assertRecordPermissions(path);
                const value = JSON.parse(readFileSync(path, "utf8")) as unknown;
                validateProtectedRecordSchema(value);
                if (value.installationId !== installationId || value.transactionId !== transactionId) throw new Error("protected temporary identity does not match its path");
                transaction = value;
            } catch (error) {
                const cause = error instanceof SyntaxError ? jsonParserDiagnostic(error) : error instanceof Error ? error.message : String(error);
                throw protectedArtifactReviewError(path, cause);
            }
        }
        if (transaction.target === target && transaction.host === host) {
            if (extension === ".tmp" && !existsSync(transactionRecordPath(target, transaction))) throw protectedArtifactReviewError(path, "the main protected record is absent, so transaction provenance cannot be established");
            const duplicate = matches.find(item => item.installationId === transaction.installationId && item.transactionId === transaction.transactionId);
            if (duplicate && !isDeepStrictEqual(duplicate, transaction)) throw new Error("Conflicting protected records for one transaction are ambiguous");
            if (!duplicate) matches.push(transaction);
        }
    }
    if (matches.length > 1) throw new Error("Multiple journal-less protected transactions are ambiguous");
    const transaction = matches[0] ?? null;
    if (transaction && transaction.status !== "completed") throw new Error("Journal-less protected transaction is not completed; preserve it for manual review");
    return transaction;
}

export function inspectProtectedRecovery(target: string, host: Host): { recoveryRequired: boolean; manualReviewRequired: boolean; diagnostic: string | null } {
    let canonicalTarget: string;
    try {
        canonicalTarget = canonicalInstallationPath(target);
    } catch (error) {
        return { recoveryRequired: false, manualReviewRequired: true, diagnostic: error instanceof Error ? error.message : String(error) };
    }
    let activeTransaction: Transaction | undefined;
    let recoveryRequired = false;
    let manualReviewRequired = false;
    let diagnostic: string | null = null;
    if (hasActiveTransaction(canonicalTarget)) {
        try {
            activeTransaction = validateTransaction(canonicalTarget, host);
            recoveryRequired = true;
        } catch (error) {
            manualReviewRequired = true;
            diagnostic = error instanceof Error ? error.message : String(error);
        }
    }
    try {
        const transaction = findJournalLessTransaction(canonicalTarget, host, activeTransaction);
        if (transaction) recoveryRequired = true;
    } catch (error) {
        manualReviewRequired = true;
        diagnostic = error instanceof Error ? error.message : String(error);
    }
    return { recoveryRequired, manualReviewRequired, diagnostic };
}

function finalizeJournalLessTransaction(target: string, host: Host, approve: boolean): Record<string, unknown> {
    const installation = readInstallation(target);
    const transaction = findJournalLessTransaction(target, host);
    if (!transaction) {
        if (installation?.activeTransactionId) throw new Error("Protected completed record is missing after journal removal");
        return { dryRun: !approve, recovered: false, finalized: false, recoveryRequired: false, files: [] };
    }
    const plan = { ...recoveryPlan(transaction, approve), finalized: approve };
    if (!approve) return plan;
    verifyTransactionState(target, transaction, transaction.outcome!, { recoveryArtifactsRemoved: true, allowFinalizedIdentity: true });
    finalizeVerifiedTransaction(target, transaction, transaction.outcome!, false);
    return { ...plan, recoveryRequired: false };
}

function recoverInstallationLocked(target: string, host: Host, approve: boolean): Record<string, unknown> {
    if (!hasActiveTransaction(target)) return finalizeJournalLessTransaction(target, host, approve);
    const transaction = validateTransaction(target, host);
    const plan = recoveryPlan(transaction, approve);
    if (!approve) return plan;
    const installationBeforeRecovery = readInstallation(target);
    if (!installationBeforeRecovery) throw new Error("Installation identity is missing");
    const protectedRecord = readTransactionRecord(target, transaction);
    if (protectedRecord.status === "completed") {
        verifyTransactionState(target, transaction, protectedRecord.outcome!, { allowFinalizedIdentity: true });
        finalizeVerifiedTransaction(target, transaction, protectedRecord.outcome!, true);
        return { ...plan, finalized: true };
    }
    cleanupMetadataTemporaries(target, transaction, installationBeforeRecovery);
    for (const file of transaction.files) {
        safeDestination(target, file.path);
        cleanupAtomicTemporary(target, file);
        validateBackup(target, file);
        validateCurrentFile(target, file);
        const destination = safeDestination(target, file.path);
        if (file.existed) atomicCopy(safeDestination(target, `.weave/recovery/files/${file.path}`), destination, safeDestination(target, file.temporaryPath!), true);
        else if (existsSync(destination)) {
            rmSync(destination);
            pruneEmptyParents(target, file.path);
        }
    }
    const lock = safeDestination(target, ".weave/lock.json");
    if (transaction.lockExisted) atomicCopy(safeDestination(target, ".weave/recovery/lock.json"), lock);
    else rmSync(lock, { force: true });
    verifyTransactionState(target, transaction, "recovered");
    writeTransactionRecord(target, { ...transaction, status: "completed", outcome: "recovered" }, true);
    finalizeVerifiedTransaction(target, transaction, "recovered", true);
    return plan;
}

export function beginTransaction(options: { target: string; host: Host; operation: Operation; files: PlannedFile[]; previousLock: LockFile | null; nextLock: LockFile | null; installationExisted?: boolean; transactionId?: string }): Transaction {
    const { host, operation, files, previousLock, nextLock } = options;
    const target = canonicalInstallationPath(options.target);
    const transactionId = options.transactionId ?? randomUUID();
    if (hasActiveTransaction(target)) throw new Error("An interrupted installation requires explicit recovery before changes");
    if (existsSync(recoveryPath(target))) throw new Error("Stale recovery data requires review before changes");
    const installation = ensureInstallation(target, host, transactionId);
    const installationExisted = options.installationExisted ?? installation.existed;
    if (previousLock?.installationId && previousLock.installationId !== installation.value.installationId) throw new Error("Installation lock belongs to another installation");
    if (operation === "uninstall" ? nextLock !== null : !nextLock) throw new Error("Invalid next installation lock");
    if (nextLock && nextLock.installationId !== installation.value.installationId) throw new Error("Next installation lock has the wrong identity");
    mkdirSync(join(recoveryPath(target), "files"), { recursive: true });
    let transaction: Transaction | null = null;
    try {
        const entries: TransactionFile[] = [];
        for (const planned of files) {
            safeDestination(target, planned.path);
            if (!managedPath(host, planned.path)) throw new Error(`Transaction path is outside managed host content: ${planned.path}`);
            const destination = safeDestination(target, planned.path);
            const stat = lstat(destination);
            const existed = Boolean(stat);
            if (stat && (!stat.isFile() || stat.isSymbolicLink())) throw new Error(`Transaction destination is not a regular file: ${planned.path}`);
            if (planned.action === "remove" && !existed) throw new Error(`Cannot remove missing file: ${planned.path}`);
            if (planned.action === "write" && !isHash(planned.afterHash)) throw new Error("Missing transaction output hash");
            if (planned.action === "remove" && planned.afterHash !== null) throw new Error("Ambiguous transaction removal");
            const beforeHash = existed ? hash(destination) : null;
            if (existed) {
                const backup = safeDestination(target, `.weave/recovery/files/${planned.path}`);
                mkdirSync(dirname(backup), { recursive: true });
                copyFileSync(destination, backup);
            }
            entries.push({ ...planned, existed, beforeHash, backupHash: beforeHash, temporaryPath: `${planned.path}.weave-${randomUUID()}.tmp` });
        }
        let lockBackupHash: string | null = null;
        if (previousLock) {
            const lock = safeDestination(target, ".weave/lock.json");
            const backup = safeDestination(target, ".weave/recovery/lock.json");
            copyFileSync(lock, backup);
            lockBackupHash = hash(backup);
        }
        transaction = {
            schemaVersion: "weave.install-transaction/v2",
            target,
            transactionId,
            installationId: installation.value.installationId,
            host,
            operation,
            status: "applying",
            installationExisted,
            files: entries,
            lockExisted: Boolean(previousLock),
            lockBackupHash,
            nextLockHash: nextLock ? hashContent(serialized(nextLock)) : null,
            ...transactionTemporaries(installation.value.installationId, transactionId),
        };
        writeTransactionRecord(target, transaction);
        atomicJson(installationPath(target), { ...installation.value, activeTransactionId: transaction.transactionId }, safeDestination(target, transaction.installationTemporaryPath));
        atomicJson(activeTransactionPath(target), transaction, safeDestination(target, transaction.journalTemporaryPath));
        return transaction;
    } catch (error) {
        if (transaction) deleteTransactionRecord(target, transaction);
        rmSync(recoveryPath(target), { recursive: true });
        if (installationExisted) atomicJson(installationPath(target), { ...installation.value, activeTransactionId: null }, safeDestination(target, transactionTemporaries(installation.value.installationId, transactionId).installationTemporaryPath));
        else rmSync(installationPath(target), { force: true });
        throw error;
    }
}

function finishTransaction(target: string, transaction: Transaction): void {
    verifyTransactionState(target, transaction, "applied");
    writeTransactionRecord(target, { ...transaction, status: "completed", outcome: "applied" }, true);
    finalizeVerifiedTransaction(target, transaction, "applied", true);
}

function pruneEmptyParents(target: string, path: string): void {
    let directory = dirname(safeDestination(target, path));
    const root = resolve(target);
    while (directory !== root && directory.startsWith(root)) {
        if (!existsSync(directory) || readdirSync(directory).length) break;
        rmSync(directory, { recursive: true });
        directory = dirname(directory);
    }
}

function interruptedResult(target: string, host: Host, approve: boolean): Record<string, unknown> {
    if (approve) throw new Error(`Interrupted installation requires review: run weave recover --host ${host} --target ${target} without --yes, then rerun with --yes`);
    return { dryRun: true, recoveryRequired: true, host, target: resolve(target), files: [], capabilities: {}, compatibility: "Untested" };
}

function installCapabilitiesLocked(options: { root: string; target: string; host: Host; ids?: string[]; version?: string; approve: boolean; update?: boolean }): Record<string, unknown> {
    if (hasActiveTransaction(options.target)) return interruptedResult(options.target, options.host, options.approve);
    const lock = readLock(options.target);
    if (options.update && !lock) throw new Error("No installation lock exists; use install");
    if (!options.update && lock) throw new Error("An installation already exists; use update or uninstall");
    if (lock && lock.host !== options.host) throw new Error(`Installation belongs to ${lock.host}, not ${options.host}`);
    if (lock) verifyOwned(options.target, lock);
    const registry = JSON.parse(readFileSync(join(options.root, "registry.json"), "utf8")) as { capabilities: Record<string, any>[] };
    const ids = options.ids?.length ? options.ids : options.update ? Object.keys(lock!.capabilities) : registry.capabilities.filter(item => item.edition === "CORE" && item.kind === "skill").map(item => item.id);
    for (const id of ids) {
        const entry = registry.capabilities.find(item => item.id === id);
        if (!entry) throw new Error(`Unknown capability ${id}`);
        if (options.version && entry.version !== options.version) throw new Error(`Requested version ${options.version} does not match registry version ${entry.version} for ${id}`);
    }
    const staging = mkdtempSync(join(tmpdir(), "weave-install-"));
    try {
        const report = generateAdapter({ root: options.root, host: options.host, output: staging, ids });
        const files = filesUnder(staging);
        const plan = { dryRun: !options.approve, recoveryRequired: false, host: options.host, target: resolve(options.target), files, capabilities: Object.fromEntries(report.capabilities.map(item => [item.id, item.version])), compatibility: "Untested" };
        if (!options.approve) return plan;
        for (const path of files) {
            const destination = safeDestination(options.target, path);
            if (existsSync(destination) && !lock?.ownedFiles[path]) throw new Error(`Refusing to overwrite unowned file ${path}`);
        }
        const removed = lock ? Object.keys(lock.ownedFiles).filter(path => !files.includes(path)) : [];
        for (const path of removed) safeDestination(options.target, path);
        if (lock) verifyOwned(options.target, lock);
        const transactionId = randomUUID();
        const installation = ensureInstallation(options.target, options.host, transactionId);
        const newLock: LockFile = { schemaVersion: "weave.install-lock/v1", host: options.host, installationId: installation.value.installationId, capabilities: plan.capabilities, ownedFiles: Object.fromEntries(files.map(path => [path, hash(join(staging, path))])) };
        const operations: PlannedFile[] = [
            ...files.map(path => ({ path, action: "write" as const, afterHash: hash(join(staging, path)) })),
            ...removed.map(path => ({ path, action: "remove" as const, afterHash: null })),
        ];
        const transaction = beginTransaction({ target: options.target, host: options.host, operation: options.update ? "update" : "install", files: operations, previousLock: lock, nextLock: newLock, installationExisted: installation.existed, transactionId });
        const transactionFiles = new Map(transaction.files.map(file => [file.path, file]));
        try {
            for (const path of files) {
                const file = transactionFiles.get(path)!;
                atomicCopy(join(staging, path), safeDestination(options.target, path), safeDestination(options.target, file.temporaryPath!));
            }
            for (const path of removed) {
                rmSync(safeDestination(options.target, path));
                pruneEmptyParents(options.target, path);
            }
            atomicJson(safeDestination(options.target, ".weave/lock.json"), newLock, safeDestination(options.target, transaction.lockTemporaryPath));
            finishTransaction(options.target, transaction);
            return { ...plan, removed };
        } catch (error) {
            throw new AggregateError([error], "Operation failed without implicit recovery; preview weave recover, then authorize it with --yes");
        }
    } finally {
        rmSync(staging, { recursive: true, force: true });
    }
}

function uninstallCapabilitiesLocked(target: string, host: Host, approve: boolean): Record<string, unknown> {
    if (hasActiveTransaction(target)) return interruptedResult(target, host, approve);
    const lock = readLock(target);
    if (!lock) throw new Error("No installation lock exists");
    if (lock.host !== host) throw new Error(`Installation belongs to ${lock.host}, not ${host}`);
    verifyOwned(target, lock);
    const files = Object.keys(lock.ownedFiles).sort();
    if (!approve) return { dryRun: true, recoveryRequired: false, files };
    const transactionId = randomUUID();
    const installation = ensureInstallation(target, host, transactionId);
    const transaction = beginTransaction({ target, host, operation: "uninstall", files: files.map(path => ({ path, action: "remove", afterHash: null })), previousLock: lock, nextLock: null, installationExisted: installation.existed, transactionId });
    try {
        for (const path of files) {
            rmSync(safeDestination(target, path));
            pruneEmptyParents(target, path);
        }
        rmSync(safeDestination(target, ".weave/lock.json"));
        verifyTransactionState(target, transaction, "applied");
        writeTransactionRecord(target, { ...transaction, status: "completed", outcome: "applied" }, true);
        finalizeVerifiedTransaction(target, transaction, "applied", true);
        return { dryRun: false, recoveryRequired: false, removed: files };
    } catch (error) {
        throw new AggregateError([error], "Uninstall failed without implicit recovery; preview weave recover, then authorize it with --yes");
    }
}

export function installCapabilities(options: { root: string; target: string; host: Host; ids?: string[]; version?: string; approve: boolean; update?: boolean }): Record<string, unknown> {
    if (!options.approve) return installCapabilitiesLocked({ ...options, target: canonicalInstallationPath(options.target) });
    return withInstallationLock(options.target, target => installCapabilitiesLocked({ ...options, target }));
}

export function uninstallCapabilities(target: string, host: Host, approve: boolean): Record<string, unknown> {
    if (!approve) return uninstallCapabilitiesLocked(canonicalInstallationPath(target), host, approve);
    return withInstallationLock(target, canonicalTarget => uninstallCapabilitiesLocked(canonicalTarget, host, approve));
}

export function recoverInstallation(target: string, host: Host, approve: boolean): Record<string, unknown> {
    if (!approve) return recoverInstallationLocked(canonicalInstallationPath(target), host, approve);
    return withInstallationLock(target, canonicalTarget => recoverInstallationLocked(canonicalTarget, host, approve));
}
