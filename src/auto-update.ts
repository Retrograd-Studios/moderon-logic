import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

export const EXTENSION_ID = 'Retrograd-Studios.moderon-logic';
export const TOGGLE_COMMAND = 'workbench.extensions.action.toggleAutoUpdateForExtension';
export const HANDLED_KEY = 'moderonLogic.autoUpdate.enabledFor';
const LOCK_FILE = 'auto-update.lock';
const LOCK_STALE_MS = 120000;
const VERIFY_ATTEMPTS = 8;
const VERIFY_INTERVAL_MS = 150;
const COMMAND_WAIT_MS = 30000;
const COMMAND_WAIT_INTERVAL_MS = 500;

/** The subset of an installed extension's `metadata` that this module reads. */
export interface InstalledExtensionMetadata {
    installedTimestamp?: number | string;
    source?: string;
    pinned?: boolean;
}

/** The subset of an `extensions.json` entry that this module reads. */
export interface InstalledExtensionEntry {
    identifier?: { id?: string };
    version?: string;
    metadata?: InstalledExtensionMetadata;
}

export type AutoUpdateReason =
    | 'not-checked'
    | 'no-extension-path'
    | 'remote-window'
    | 'not-installed'
    | 'not-vsix-install'
    | 'not-pinned'
    | 'auto-update-setting-off'
    | 'already-handled'
    | 'another-window-is-handling'
    | 'already-unpinned'
    | 'command-unavailable'
    | 'enabled'
    | 'toggle-not-confirmed'
    | 'error';

export interface AutoUpdateResult {
    changed: boolean;
    reason: AutoUpdateReason;
    toggleInvoked?: boolean;
    error?: string;
}

export interface AutoUpdateOptions {
    commandWaitMs?: number;
}

function delay(milliseconds: number): Promise<void> {
    return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

function isInstalledEntry(entry: unknown): entry is InstalledExtensionEntry {
    if (!entry || typeof entry !== 'object') {
        return false;
    }
    const identifier = (entry as InstalledExtensionEntry).identifier;
    if (!identifier || typeof identifier !== 'object') {
        return false;
    }
    return String(identifier.id || '').toLowerCase() === EXTENSION_ID.toLowerCase();
}

export function readInstalledEntry(extensionPath: string | null | undefined): InstalledExtensionEntry | null {
    if (!extensionPath) {
        return null;
    }
    try {
        const metadataPath = path.join(path.dirname(extensionPath), 'extensions.json');
        const entries: unknown = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
        if (!Array.isArray(entries)) {
            return null;
        }
        return entries.find(isInstalledEntry) ?? null;
    } catch (error) {
        return null;
    }
}

export function getInstallSignature(entry: InstalledExtensionEntry | null | undefined): string {
    const timestamp = entry && entry.metadata ? entry.metadata.installedTimestamp : undefined;
    return `${entry && entry.version ? entry.version : ''}:${timestamp === undefined ? '' : timestamp}`;
}

function isAutoUpdateSettingEnabled(): boolean {
    try {
        const value: unknown = vscode.workspace.getConfiguration('extensions').get('autoUpdate');
        return value === 'on' || value === true;
    } catch (error) {
        return false;
    }
}

function acquireLock(lockPath: string): (() => void) | null {
    for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
            const descriptor = fs.openSync(lockPath, 'wx');
            fs.writeSync(descriptor, `${process.pid} ${Date.now()}`);
            fs.closeSync(descriptor);
            return () => {
                try {
                    fs.unlinkSync(lockPath);
                } catch (error) {
                    // The lock may already be gone.
                }
            };
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
                return null;
            }
            try {
                const stat = fs.statSync(lockPath);
                if (Date.now() - stat.mtimeMs > LOCK_STALE_MS) {
                    fs.unlinkSync(lockPath);
                    continue;
                }
            } catch (statError) {
                // Treat an unreadable lock as held.
            }
            return null;
        }
    }
    return null;
}

function describeError(error: unknown): string {
    const message = error ? (error as { message?: unknown }).message : undefined;
    return message ? String(message) : String(error);
}

async function waitForCommand(commandId: string, timeoutMs: number): Promise<boolean> {
    const attempts = Math.max(1, Math.ceil(timeoutMs / COMMAND_WAIT_INTERVAL_MS));
    for (let attempt = 0; attempt < attempts; attempt += 1) {
        try {
            const commands: string[] = await vscode.commands.getCommands(true);
            if (Array.isArray(commands) && commands.includes(commandId)) {
                return true;
            }
        } catch (error) {
            // The workbench command list may not be available yet during an early activation.
        }
        await delay(COMMAND_WAIT_INTERVAL_MS);
    }
    return false;
}

// VS Code pins extensions installed from a VSIX and turns their per-extension
// Auto Update checkbox off. There is no public API or manifest field for this,
// so use VS Code's own per-extension Auto Update action when it is available.
// It is only invoked for an installed, pinned VSIX build, when automatic
// updates are enabled globally and the installation was not handled before.
export async function ensureAutoUpdateEnabled(
    context: vscode.ExtensionContext,
    options: AutoUpdateOptions = {}
): Promise<AutoUpdateResult> {
    const result: AutoUpdateResult = { changed: false, reason: 'not-checked' };
    try {
        if (!context || !context.extensionPath) {
            result.reason = 'no-extension-path';
            return result;
        }
        if (vscode.env && vscode.env.remoteName) {
            result.reason = 'remote-window';
            return result;
        }
        const entry = readInstalledEntry(context.extensionPath);
        if (!entry) {
            result.reason = 'not-installed';
            return result;
        }
        const metadata = entry.metadata || {};
        if (metadata.source !== 'vsix') {
            result.reason = 'not-vsix-install';
            return result;
        }
        if (metadata.pinned !== true) {
            result.reason = 'not-pinned';
            return result;
        }
        if (!isAutoUpdateSettingEnabled()) {
            result.reason = 'auto-update-setting-off';
            return result;
        }
        const signature = getInstallSignature(entry);
        if (context.globalState && typeof context.globalState.get === 'function' &&
            context.globalState.get(HANDLED_KEY) === signature) {
            result.reason = 'already-handled';
            return result;
        }

        let releaseLock: (() => void) | null = null;
        if (context.globalStorageUri && context.globalStorageUri.fsPath) {
            const lockPath = path.join(context.globalStorageUri.fsPath, LOCK_FILE);
            try {
                fs.mkdirSync(path.dirname(lockPath), { recursive: true });
            } catch (error) {
                // The extension storage folder normally already exists.
            }
            releaseLock = acquireLock(lockPath);
            if (!releaseLock) {
                result.reason = 'another-window-is-handling';
                return result;
            }
        }

        try {
            const currentEntry = readInstalledEntry(context.extensionPath);
            if (!currentEntry || !currentEntry.metadata || currentEntry.metadata.pinned !== true) {
                result.reason = 'already-unpinned';
                return result;
            }
            // On an early activation (for example onLanguage:eepl) the workbench
            // may not have registered its extensions actions yet, so wait for the
            // per-extension Auto Update command before giving up.
            const commandWaitMs = typeof options.commandWaitMs === 'number' && options.commandWaitMs >= 0
                ? options.commandWaitMs
                : COMMAND_WAIT_MS;
            if (!await waitForCommand(TOGGLE_COMMAND, commandWaitMs)) {
                result.reason = 'command-unavailable';
                return result;
            }
            await vscode.commands.executeCommand(TOGGLE_COMMAND, EXTENSION_ID);
            result.toggleInvoked = true;
            for (let attempt = 0; attempt < VERIFY_ATTEMPTS; attempt += 1) {
                await delay(attempt === 0 ? 100 : VERIFY_INTERVAL_MS);
                const updated = readInstalledEntry(context.extensionPath);
                if (updated && updated.metadata && updated.metadata.pinned !== true) {
                    result.changed = true;
                    result.reason = 'enabled';
                    break;
                }
            }
            if (result.changed && context.globalState && typeof context.globalState.update === 'function') {
                try {
                    await context.globalState.update(HANDLED_KEY, signature);
                } catch (error) {
                    console.error('[Moderon Logic] Failed to remember auto-update state:', error);
                }
            } else if (!result.changed) {
                result.reason = 'toggle-not-confirmed';
            }
        } finally {
            if (releaseLock) {
                releaseLock();
            }
        }
    } catch (error) {
        result.reason = 'error';
        result.error = describeError(error);
        console.error('[Moderon Logic] Failed to enable auto-update:', error);
    }
    return result;
}
