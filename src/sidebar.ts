import * as path from 'path';
import * as vscode from 'vscode';
import * as i18n from './sidebar-i18n';

export const VIEW_ID = 'moderonLogic.sidebar';
const EXTENSION_ID = 'Retrograd-Studios.moderon-logic';
const LANGUAGE_KEY = 'moderonLogic.sidebar.language';
const LAYOUT_KEY = 'moderonLogic.sidebar.layout';

const ACTIONS: Readonly<Record<string, string>> = Object.freeze({
	buildAndFlash: 'eepl.command.buildAndFlash',
	buildAndDebug: 'eepl.command.buildAndDebug',
	compileProject: 'eepl.command.compileProject',
	runSimulator: 'eepl.command.runSimulator',
	attach: 'eepl.command.attach',
	openFlasher: 'eepl.command.openFlasher',
	settings: 'eepl.command.settings',
	setTargetDevice: 'eepl.command.setTargetDevice',
	setToolchain: 'eepl.command.setToolchain',
	setBuildPreset: 'eepl.command.setBuildPreset',
	packages: 'eepl.command.packages',
	installToolchain: 'eepl.command.installToolchain',
	createNewProject: 'eepl.command.createNewProject',
	createProjectFromExample: 'eepl.command.createProjectFromExample',
	clearCache: 'eepl.command.clearCache',
	dropDebugger: 'eepl.command.dropDebugger',
	saveAll: 'workbench.action.files.saveAll',
	openFolder: 'workbench.action.files.openFolder'
});

export interface SidebarLayout {
	explorer: number;
	tools: number;
	settings: number;
}

export interface SidebarSettings {
	target: { name: string; description: string | null } | null;
	toolchain: { version: string | null; label: string | null } | null;
	preset: string | null;
	flash: {
		port: string | null;
		baudrate: string | null;
	};
}

export type SidebarLanguageListener = (language: i18n.SidebarLanguage) => void;

interface StoredTargetSettings {
	devName?: string;
	description?: string;
}

interface StoredToolchainSettings {
	ver?: unknown;
	label?: unknown;
}

interface ExcludeMatcher {
	hasSlash: boolean;
	regex: RegExp;
}

interface TreeEntry {
	name: string;
	path: string;
	relativePath: string;
	isDirectory: boolean;
}

interface WorkspaceRootInfo {
	name: string;
	path: string;
}

function getNonce(): string {
	const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	let value = '';
	for (let index = 0; index < 32; index += 1) {
		value += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
	}
	return value;
}

function toPosix(value: string): string {
	return value.replace(/\\/g, '/');
}

function globToRegExp(pattern: string): RegExp {
	const normalized = toPosix(pattern);
	let source = '';
	for (let index = 0; index < normalized.length; index += 1) {
		const character = normalized[index];
		if (character === '*') {
			if (normalized[index + 1] === '*') {
				index += 1;
				if (normalized[index + 1] === '/') {
					index += 1;
					source += '(?:.*/)?';
				} else {
					source += '.*';
				}
			} else {
				source += '[^/]*';
			}
		} else if (character === '?') {
			source += '[^/]';
		} else if ('\\^$.|+()[]{}'.includes(character)) {
			source += '\\' + character;
		} else {
			source += character;
		}
	}
	return new RegExp('^' + source + '$');
}

function isPathInside(childPath: string, parentPath: string): boolean {
	const child = path.resolve(childPath);
	const parent = path.resolve(parentPath);
	const relative = path.relative(parent, child);
	return relative === '' || (relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative));
}

function isExcluded(name: string, relativePath: string, isDirectory: boolean, matchers: ExcludeMatcher[]): boolean {
	const normalized = toPosix(relativePath);
	const candidate = isDirectory ? normalized + '/' : normalized;
	return matchers.some((matcher) => {
		if (matcher.hasSlash) {
			return matcher.regex.test(candidate) || matcher.regex.test(normalized);
		}
		return matcher.regex.test(name);
	});
}

function compareEntries(first: { name: string; isDirectory: boolean }, second: { name: string; isDirectory: boolean }): number {
	if (first.isDirectory !== second.isDirectory) {
		return first.isDirectory ? -1 : 1;
	}
	return first.name.localeCompare(second.name, undefined, { numeric: true, sensitivity: 'base' });
}

function normalizeLayout(value: unknown): SidebarLayout | null {
	if (!value || typeof value !== 'object') {
		return null;
	}
	const source = value as Record<string, unknown>;
	const heights = ['explorer', 'tools', 'settings'].map((key) => Number(source[key]));
	if (!heights.every((height) => Number.isFinite(height) && height > 0)) {
		return null;
	}
	const total = heights[0] + heights[1] + heights[2];
	return total > 0
		? { explorer: heights[0] / total, tools: heights[1] / total, settings: heights[2] / total }
		: null;
}

function getErrorMessage(error: unknown): string | undefined {
	if (!error) {
		return undefined;
	}
	const message = (error as { message?: unknown }).message;
	return message ? String(message) : undefined;
}

export class ModeronLogicSidebarProvider implements vscode.WebviewViewProvider, vscode.Disposable {
	context: vscode.ExtensionContext;
	extensionUri: vscode.Uri;
	view: vscode.WebviewView | undefined;
	viewDisposables: vscode.Disposable[];
	refreshTimer: ReturnType<typeof setTimeout> | undefined;
	ready: Promise<unknown>;
	languageListeners: Set<SidebarLanguageListener>;
	languageSetting: i18n.SidebarLanguageSetting;
	language: i18n.SidebarLanguage;
	layout: SidebarLayout | null;

	constructor(context: vscode.ExtensionContext) {
		this.context = context;
		this.extensionUri = context.extensionUri;
		this.view = undefined;
		this.viewDisposables = [];
		this.refreshTimer = undefined;
		this.ready = Promise.resolve();
		this.languageListeners = new Set<SidebarLanguageListener>();
		const storedLanguage = context.globalState && typeof context.globalState.get === 'function'
			? context.globalState.get<unknown>(LANGUAGE_KEY, 'auto')
			: 'auto';
		this.languageSetting = i18n.normalizeLanguageSetting(storedLanguage);
		this.language = i18n.resolveLanguage(this.languageSetting, vscode.env ? vscode.env.language : undefined);
		const storedLayout = context.globalState && typeof context.globalState.get === 'function'
			? normalizeLayout(context.globalState.get<unknown>(LAYOUT_KEY, null))
			: null;
		this.layout = storedLayout;
		this.registerListeners();
	}

	setReady(promise: unknown): void {
		this.ready = Promise.resolve(promise).catch(() => undefined);
	}

	onLanguageChanged(listener: SidebarLanguageListener): vscode.Disposable {
		this.languageListeners.add(listener);
		return {
			dispose: () => {
				this.languageListeners.delete(listener);
			}
		};
	}

	notifyLanguageChanged(): void {
		for (const listener of Array.from(this.languageListeners)) {
			try {
				listener(this.language);
			} catch (error) {
				console.error('[Moderon Logic] Language listener failed:', error);
			}
		}
	}

	registerListeners(): void {
		const disposables: vscode.Disposable[] = [];
		disposables.push(vscode.workspace.onDidChangeWorkspaceFolders(() => {
			this.postWorkspace();
			this.postSettings();
			this.postActiveFile();
		}));
		disposables.push(vscode.window.onDidChangeActiveTextEditor(() => this.postActiveFile()));
		disposables.push(vscode.workspace.onDidChangeConfiguration((event) => {
			if (event.affectsConfiguration('eepl')) {
				this.postSettings();
			}
			if (event.affectsConfiguration('files.exclude')) {
				this.postWorkspace();
			}
		}));

		const watcher = vscode.workspace.createFileSystemWatcher('**/*');
		const scheduleRefresh = () => {
			if (this.refreshTimer) {
				clearTimeout(this.refreshTimer);
			}
			this.refreshTimer = setTimeout(() => {
				this.refreshTimer = undefined;
				this.postWorkspace();
			}, 450);
		};
		disposables.push(watcher, watcher.onDidCreate(scheduleRefresh), watcher.onDidDelete(scheduleRefresh));
		this.context.subscriptions.push(...disposables);
	}

	resolveWebviewView(webviewView: vscode.WebviewView): void {
		this.disposeViewDisposables();
		this.view = webviewView;

		const webview = webviewView.webview;
		webview.options = {
			enableScripts: true,
			localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'media', 'sidebar')]
		};
		webview.html = this.getHtml(webview);

		this.viewDisposables.push(webview.onDidReceiveMessage((message) => {
			this.onMessage(message).catch((error) => {
				console.error('[Moderon Logic] Sidebar message failed:', error);
			});
		}));
		this.viewDisposables.push(webviewView.onDidDispose(() => {
			if (this.view === webviewView) {
				this.view = undefined;
			}
			this.disposeViewDisposables();
		}));
	}

	disposeViewDisposables(): void {
		for (const disposable of this.viewDisposables.splice(0)) {
			try {
				disposable.dispose();
			} catch (error) {
				console.error('[Moderon Logic] Sidebar dispose failed:', error);
			}
		}
	}

	dispose(): void {
		if (this.refreshTimer) {
			clearTimeout(this.refreshTimer);
			this.refreshTimer = undefined;
		}
		this.disposeViewDisposables();
		this.view = undefined;
		this.languageListeners.clear();
	}

	safePost(message: unknown): void {
		if (!this.view) {
			return;
		}
		this.view.webview.postMessage(message).then(undefined, () => undefined);
	}

	getHtml(webview: vscode.Webview): string {
		const stylesUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'sidebar', 'sidebar.css'));
		const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'sidebar', 'sidebar.js'));
		const nonce = getNonce();
		const localePayload = JSON.stringify({
			language: this.language,
			strings: i18n.getStrings(this.language)
		}).replace(/</g, '\\u003c');
		const layoutPayload = JSON.stringify(this.layout).replace(/</g, '\\u003c');
		const csp = [
			"default-src 'none'",
			`img-src ${webview.cspSource} data:`,
			`style-src ${webview.cspSource} 'unsafe-inline'`,
			`script-src 'nonce-${nonce}'`
		].join('; ');

		return `<!DOCTYPE html>
<html lang="${this.language}">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<meta http-equiv="Content-Security-Policy" content="${csp}">
	<link rel="stylesheet" href="${stylesUri}">
	<title>Moderon Logic</title>
</head>
<body>
	<div class="layout">
		<section class="panel panel--explorer" aria-label="Explorer" data-i18n-aria-label="explorer">
			<header class="section-head">
				<div class="head-title">
					<span class="eyebrow" data-i18n="explorer">Explorer</span>
					<span id="workspace-name" class="head-sub"></span>
				</div>
				<div class="head-actions">
					<button id="save-all" class="icon-button" type="button" data-action="saveAll" title="Save all files" aria-label="Save all files" data-i18n-title="saveAllTitle" data-i18n-aria-label="saveAllTitle"><span class="icon" data-icon="save"></span></button>
					<button id="reveal-active" class="icon-button" type="button" title="Reveal active file" aria-label="Reveal active file" data-i18n-title="revealActiveFile" data-i18n-aria-label="revealActiveFile" disabled><span class="icon" data-icon="target"></span></button>
					<button id="collapse-all" class="icon-button" type="button" title="Collapse all folders" aria-label="Collapse all folders" data-i18n-title="collapseAllFolders" data-i18n-aria-label="collapseAllFolders"><span class="icon" data-icon="collapse"></span></button>
					<button id="refresh" class="icon-button" type="button" title="Refresh explorer" aria-label="Refresh explorer" data-i18n-title="refreshExplorer" data-i18n-aria-label="refreshExplorer"><span class="icon" data-icon="refresh"></span></button>
					<button id="language-button" class="icon-button" type="button" title="Language" aria-label="Language" data-i18n-title="language" data-i18n-aria-label="language"><span class="icon" data-icon="globe"></span></button>
				</div>
			</header>
			<div class="panel-body explorer-body">
				<div id="tree" class="tree" role="tree" aria-label="Project files" data-i18n-aria-label="projectFiles"></div>
				<div id="explorer-empty" class="empty-state" hidden>
					<div class="empty-art"><span class="icon" data-icon="file-code"></span></div>
					<div class="empty-title" data-i18n="noProjectOpen">No project open</div>
					<div class="empty-text" data-i18n="noProjectText">Open a folder or create an EEPL project to browse project files in Moderon Logic.</div>
					<div class="empty-actions">
						<button class="btn btn-primary btn-compact" type="button" data-action="openFolder"><span class="icon" data-icon="folder-open"></span><span data-i18n="openFolder">Open Folder</span></button>
						<button class="btn btn-secondary btn-compact" type="button" data-action="createNewProject"><span class="icon" data-icon="plus"></span><span data-i18n="createProject">Create project</span></button>
					</div>
				</div>
			</div>
		</section>

		<div class="divider" role="separator"></div>

		<section class="panel panel--tools" aria-label="Tools" data-i18n-aria-label="tools">
			<header class="section-head">
				<div class="head-title"><span class="eyebrow" data-i18n="tools">Tools</span></div>
				<button id="more-actions" class="text-button" type="button" title="More Moderon Logic actions" data-i18n-title="moreButtonTitle"><span data-i18n="more">More</span><span class="icon" data-icon="more"></span></button>
			</header>
			<div class="panel-body tools-body">
				<div class="primary-actions">
					<button class="btn btn-primary action-primary" type="button" data-action="buildAndFlash" data-requires-workspace="true" title="Build and Flash to Target" data-i18n-title="flashToTargetTitle">
						<span class="icon action-icon" data-icon="flash"></span>
						<span class="action-copy"><span class="action-title" data-i18n="flashToTarget">Flash to target</span><span class="action-sub" data-i18n="flashToTargetSub">Build + flash</span></span>
					</button>
					<button class="btn btn-primary action-primary" type="button" data-action="compileProject" data-requires-workspace="true" title="Compile project" data-i18n-title="compileTitle">
						<span class="icon action-icon" data-icon="compile"></span>
						<span class="action-copy"><span class="action-title" data-i18n="compile">Compile</span><span class="action-sub" data-i18n="compileSub">Build project</span></span>
					</button>
				</div>
				<div class="secondary-actions">
					<button class="btn btn-secondary action-secondary" type="button" data-action="runSimulator" data-requires-workspace="true" title="Run Simulator" data-i18n-title="simulatorTitle"><span class="icon" data-icon="play"></span><span data-i18n="simulator">Simulator</span></button>
					<button class="btn btn-secondary action-secondary" type="button" data-action="openFlasher" data-requires-workspace="true" title="Open Boot loader" data-i18n-title="eflasherTitle"><span class="icon" data-icon="hammer"></span><span data-i18n="eflasher">Boot loader</span></button>
					<button class="btn btn-secondary action-secondary" type="button" data-action="createNewProject" title="Create a new EEPL project" data-i18n-title="createNewProjectDescription"><span class="icon" data-icon="plus"></span><span data-i18n="createNewProject">Create new project</span></button>
					<button class="btn btn-secondary action-secondary" type="button" data-action="createProjectFromExample" title="Start from an installed example" data-i18n-title="createProjectFromExampleDescription"><span class="icon" data-icon="folder-open"></span><span data-i18n="createProjectFromExample">Create new project from example</span></button>
				</div>
				<div class="tools-divider" data-i18n="inDevelopment">In development</div>
				<div class="wip-actions">
					<button class="btn action-wip" type="button" data-action="attach" title="Tool in development" data-i18n-title="inDevelopmentTooltip"><span class="icon" data-icon="plug"></span><span data-i18n="attach">Attach and start Debug</span></button>
					<button class="btn action-wip" type="button" data-action="buildAndDebug" title="Tool in development" data-i18n-title="inDevelopmentTooltip"><span class="icon" data-icon="debug"></span><span data-i18n="flashAndDebug">Flash and start Debug</span></button>
				</div>
			</div>
		</section>

		<div class="divider" role="separator"></div>

		<section class="panel panel--settings" aria-label="Settings" data-i18n-aria-label="settings">
			<header class="section-head">
				<div class="head-title"><span class="eyebrow" data-i18n="settings">Settings</span></div>
				<button class="icon-button" type="button" data-action="settings" title="Open Moderon Logic settings" aria-label="Open Moderon Logic settings" data-i18n-title="openSettings" data-i18n-aria-label="openSettings"><span class="icon" data-icon="gear"></span></button>
			</header>
			<div class="panel-body settings-body">
				<div class="settings-list">
					<button class="setting-row" id="target-row" type="button" data-action="setTargetDevice" title="Select target device">
						<span class="icon setting-icon" data-icon="chip"></span>
						<span class="setting-copy"><span class="setting-label" data-i18n="targetDevice">Target device</span><span class="setting-value is-missing" id="target-value">Not selected</span></span>
						<span class="icon setting-chevron" data-icon="chevron-right"></span>
					</button>
					<button class="setting-row" id="toolchain-row" type="button" data-action="setToolchain" title="Select toolchain">
						<span class="icon setting-icon" data-icon="layers"></span>
						<span class="setting-copy"><span class="setting-label" data-i18n="toolchain">Toolchain</span><span class="setting-value is-missing" id="toolchain-value">Not installed</span></span>
						<span class="icon setting-chevron" data-icon="chevron-right"></span>
					</button>
					<button class="setting-row" id="preset-row" type="button" data-action="setBuildPreset" title="Select build preset">
						<span class="icon setting-icon" data-icon="sliders"></span>
						<span class="setting-copy"><span class="setting-label" data-i18n="buildPreset">Build preset</span><span class="setting-value" id="preset-value">OpDebug</span></span>
						<span class="icon setting-chevron" data-icon="chevron-right"></span>
					</button>
					<button class="setting-row" id="flash-row" type="button" title="Open flash settings">
						<span class="icon setting-icon" data-icon="plug"></span>
						<span class="setting-copy"><span class="setting-label" data-i18n="flashPort">Flash port</span><span class="setting-value" id="flash-value">COM3 · 9600 baud</span></span>
						<span class="icon setting-chevron" data-icon="chevron-right"></span>
					</button>
				</div>
				<button class="btn btn-settings" type="button" data-action="settings" title="Open Moderon Logic settings" data-i18n-title="openSettings">
					<span class="icon" data-icon="gear"></span>
					<span data-i18n="openSettingsButton">Open Moderon Logic settings</span>
					<span class="icon settings-arrow" data-icon="external"></span>
				</button>
				<div class="settings-hint">@ext:Retrograd-Studios.moderon-logic</div>
			</div>
		</section>
	</div>
	<script nonce="${nonce}">window.__MODERON_LAYOUT = ${layoutPayload};</script>
	<script nonce="${nonce}">window.__MODERON_I18N = ${localePayload};</script>
	<script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
	}

	async onMessage(message: unknown): Promise<void> {
		if (!message || typeof message !== 'object') {
			return;
		}
		const data = message as Record<string, unknown>;
		switch (data.type) {
			case 'ready':
			case 'refresh':
				this.postWorkspace();
				this.postSettings();
				this.postActiveFile();
				break;
			case 'readDir':
				await this.readDirectoryAndPost(data.path, data.generation);
				break;
			case 'openFile':
				await this.openFile(data.path);
				break;
			case 'execute':
				await this.executeAction(data.action);
				break;
			case 'more':
				await this.showMoreActions();
				break;
			case 'openSetting':
				await this.openSetting(data.query);
				break;
			case 'selectLanguage':
				await this.selectLanguage();
				break;
			case 'saveLayout':
				await this.saveLayout(data.layout);
				break;
			default:
				break;
		}
	}

	postWorkspace(): void {
		const folders = vscode.workspace.workspaceFolders || [];
		const roots = folders.map((folder) => ({
			name: folder.name,
			path: folder.uri.fsPath,
			isDirectory: true,
			isRoot: true
		}));
		this.safePost({
			type: 'workspace',
			roots,
			workspaceName: vscode.workspace.name || (roots[0] ? roots[0].name : ''),
			hasWorkspace: roots.length > 0
		});
	}

	getSettings(): SidebarSettings {
		const configuration = vscode.workspace.getConfiguration('eepl');
		const target = configuration.get<StoredTargetSettings | null>('target.device');
		const toolchain = configuration.get<StoredToolchainSettings | null>('toolchain.version');
		const preset = configuration.get<unknown>('build.presets');
		const flashPort = configuration.get<unknown>('eflash.port');
		const flashBaudrate = configuration.get<unknown>('eflash.baudrate');

		const targetName = target && typeof target === 'object' && target.devName && target.devName !== 'Select Target'
			? target.devName
			: null;
		const targetDescription = target && typeof target === 'object' && target.description && target.description !== '[Device]'
			? target.description
			: null;
		const toolchainVersion = toolchain && typeof toolchain === 'object' && typeof toolchain.ver === 'string'
			? toolchain.ver
			: null;
		const toolchainLabel = toolchain && typeof toolchain === 'object' && typeof toolchain.label === 'string'
			? toolchain.label
			: null;

		return {
			target: targetName ? { name: targetName, description: targetDescription } : null,
			toolchain: toolchainVersion || toolchainLabel ? { version: toolchainVersion, label: toolchainLabel } : null,
			preset: typeof preset === 'string' && preset ? preset : null,
			flash: {
				port: typeof flashPort === 'string' && flashPort ? flashPort : null,
				baudrate: flashBaudrate !== undefined && flashBaudrate !== null ? String(flashBaudrate) : null
			}
		};
	}

	postSettings(): void {
		this.safePost({ type: 'settings', settings: this.getSettings() });
	}

	postLocale(): void {
		this.safePost({
			type: 'locale',
			language: this.language,
			strings: i18n.getStrings(this.language)
		});
	}

	findWorkspaceRoot(targetPath: string): WorkspaceRootInfo | undefined {
		const folders = vscode.workspace.workspaceFolders || [];
		for (const folder of folders) {
			if (isPathInside(targetPath, folder.uri.fsPath)) {
				return { name: folder.name, path: folder.uri.fsPath };
			}
		}
		return undefined;
	}

	getExcludeMatchers(rootPath: string): ExcludeMatcher[] {
		const configuration = vscode.workspace.getConfiguration('files', vscode.Uri.file(rootPath));
		const excludes = configuration.get<Record<string, unknown>>('exclude') || {};
		return Object.keys(excludes)
			.filter((pattern) => Boolean(excludes[pattern]))
			.map((pattern) => {
				const normalized = toPosix(pattern);
				return { hasSlash: normalized.includes('/'), regex: globToRegExp(normalized) };
			});
	}

	async readDirectoryAndPost(directoryPath: unknown, generation: unknown): Promise<void> {
		if (typeof directoryPath !== 'string') {
			return;
		}
		const strings = i18n.getStrings(this.language);
		const root = this.findWorkspaceRoot(directoryPath);
		if (!root) {
			this.safePost({
				type: 'dirError',
				path: directoryPath,
				generation,
				message: strings.outsideWorkspaceError
			});
			return;
		}

		try {
			const entries = await vscode.workspace.fs.readDirectory(vscode.Uri.file(directoryPath));
			const matchers = this.getExcludeMatchers(root.path);
			const items = entries
				.map(([name, type]): TreeEntry => {
					const fullPath = path.join(directoryPath, name);
					return {
						name,
						path: fullPath,
						relativePath: path.relative(root.path, fullPath),
						isDirectory: (type & vscode.FileType.Directory) !== 0
					};
				})
				.filter((item) => !isExcluded(item.name, item.relativePath, item.isDirectory, matchers))
				.map(({ relativePath, ...item }) => item)
				.sort(compareEntries);
			this.safePost({ type: 'dir', path: directoryPath, generation, entries: items });
		} catch (error) {
			this.safePost({
				type: 'dirError',
				path: directoryPath,
				generation,
				message: getErrorMessage(error) ?? 'Unable to read the folder.'
			});
		}
	}

	async openFile(filePath: unknown): Promise<void> {
		if (typeof filePath !== 'string' || !this.findWorkspaceRoot(filePath)) {
			return;
		}
		try {
			const stat = await vscode.workspace.fs.stat(vscode.Uri.file(filePath));
			if ((stat.type & vscode.FileType.Directory) !== 0) {
				return;
			}
			await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(filePath));
		} catch (error) {
			const strings = i18n.getStrings(this.language);
			vscode.window.showErrorMessage(`${strings.openFileError} ${getErrorMessage(error) ?? ''}`.trim());
		}
	}

	async executeAction(action: unknown): Promise<void> {
		const command = ACTIONS[action as string];
		if (!command) {
			return;
		}
		try {
			if (action !== 'openFolder' && action !== 'saveAll') {
				await this.ready;
			}
			await vscode.commands.executeCommand(command);
		} catch (error) {
			const strings = i18n.getStrings(this.language);
			vscode.window.showErrorMessage(`${strings.commandFailed} ${getErrorMessage(error) ?? ''}`.trim());
		}
	}

	async showMoreActions(): Promise<void> {
		const strings = i18n.getStrings(this.language);
		const hasWorkspace = (vscode.workspace.workspaceFolders || []).length > 0;
		const items = [
			{ label: '$(package) ' + strings.packages, description: strings.packagesDescription, action: 'packages' },
			{ label: '$(cloud-download) ' + strings.installToolchain, description: strings.installToolchainDescription, action: 'installToolchain' },
			{ label: '$(new-folder) ' + strings.createNewProject, description: strings.createNewProjectDescription, action: 'createNewProject' },
			{ label: '$(file-symlink-directory) ' + strings.createProjectFromExample, description: strings.createProjectFromExampleDescription, action: 'createProjectFromExample' },
			{ label: '$(debug-disconnect) ' + strings.dropDebugger, description: strings.dropDebuggerDescription, action: 'dropDebugger' }
		];
		if (hasWorkspace) {
			items.push({ label: '$(trash) ' + strings.clearCache, description: strings.clearCacheDescription, action: 'clearCache' });
		}
		const selected = await vscode.window.showQuickPick(items, {
			title: strings.actionsTitle,
			placeHolder: strings.actionsPlaceholder
		});
		if (selected) {
			await this.executeAction(selected.action);
		}
	}

	async openSetting(query: unknown): Promise<void> {
		try {
			const filter = `@ext:${EXTENSION_ID}${typeof query === 'string' && query ? ' ' + query : ''}`;
			await vscode.commands.executeCommand('workbench.action.openSettings', filter);
		} catch (error) {
			const strings = i18n.getStrings(this.language);
			vscode.window.showErrorMessage(`${strings.openSettingsError} ${getErrorMessage(error) ?? ''}`.trim());
		}
	}

	async selectLanguage(): Promise<void> {
		const strings = i18n.getStrings(this.language);
		const items = [
			{
				value: 'auto',
				label: strings.languageAuto,
				description: strings.languageAutoDescription
			},
			{
				value: 'en',
				label: strings.languageEnglish,
				description: strings.languageEnglishDescription
			},
			{
				value: 'ru',
				label: strings.languageRussian,
				description: strings.languageRussianDescription
			}
		].map((item) => ({
			value: item.value,
			label: (item.value === this.languageSetting ? '$(pass-filled) ' : '$(circle-large-outline) ') + item.label,
			description: item.description
		}));

		const selected = await vscode.window.showQuickPick(items, {
			title: strings.languagePickerTitle,
			placeHolder: strings.languagePickerPlaceholder
		});
		if (!selected) {
			return;
		}

		this.languageSetting = i18n.normalizeLanguageSetting(selected.value);
		this.language = i18n.resolveLanguage(this.languageSetting, vscode.env ? vscode.env.language : undefined);
		try {
			if (this.context.globalState && typeof this.context.globalState.update === 'function') {
				await this.context.globalState.update(LANGUAGE_KEY, this.languageSetting);
			}
		} catch (error) {
			console.error('[Moderon Logic] Failed to save language:', error);
		}
		this.notifyLanguageChanged();
		this.postLocale();
	}

	async saveLayout(layout: unknown): Promise<void> {
		const normalized = normalizeLayout(layout);
		if (!normalized) {
			return;
		}
		this.layout = normalized;
		try {
			if (this.context.globalState && typeof this.context.globalState.update === 'function') {
				await this.context.globalState.update(LAYOUT_KEY, normalized);
			}
		} catch (error) {
			console.error('[Moderon Logic] Failed to save layout:', error);
		}
	}

	postActiveFile(): void {
		if (!this.view) {
			return;
		}
		const editor = vscode.window.activeTextEditor;
		if (!editor || editor.document.uri.scheme !== 'file') {
			this.safePost({ type: 'active', path: null, ancestors: [] });
			return;
		}
		const filePath = editor.document.uri.fsPath;
		const root = this.findWorkspaceRoot(filePath);
		if (!root) {
			this.safePost({ type: 'active', path: null, ancestors: [] });
			return;
		}

		const ancestors: string[] = [];
		let current = path.dirname(filePath);
		const resolvedRoot = path.resolve(root.path);
		while (isPathInside(current, resolvedRoot)) {
			ancestors.unshift(current);
			if (path.resolve(current) === resolvedRoot) {
				break;
			}
			const parent = path.dirname(current);
			if (parent === current) {
				break;
			}
			current = parent;
		}
		this.safePost({ type: 'active', path: filePath, ancestors });
	}
}
