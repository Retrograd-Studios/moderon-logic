(function () {
	'use strict';

	const vscode = acquireVsCodeApi();

	const ICONS = {
		file: '<path d="M4.2 1.8h4.9l2.7 2.7v9.2c0 .4-.3.7-.7.7H4.2a.7.7 0 0 1-.7-.7V2.5c0-.4.3-.7.7-.7Z"/><path d="M9.1 1.8v2.7h2.7"/>',
		'file-code': '<path d="M4.2 1.8h4.9l2.7 2.7v9.2c0 .4-.3.7-.7.7H4.2a.7.7 0 0 1-.7-.7V2.5c0-.4.3-.7.7-.7Z"/><path d="M9.1 1.8v2.7h2.7"/><path d="M6.6 8.2 5.2 9.6l1.4 1.4M9.4 8.2l1.4 1.4-1.4 1.4"/>',
		'file-text': '<path d="M4.2 1.8h4.9l2.7 2.7v9.2c0 .4-.3.7-.7.7H4.2a.7.7 0 0 1-.7-.7V2.5c0-.4.3-.7.7-.7Z"/><path d="M9.1 1.8v2.7h2.7"/><path d="M5.6 8.2h4.8M5.6 10.2h4.8M5.6 12.2h2.8"/>',
		image: '<rect x="2.3" y="3.1" width="11.4" height="9.8" rx="1.4"/><circle cx="5.7" cy="6.3" r=".9"/><path d="m2.8 11.3 3.2-2.8 2.3 2.1 1.9-1.7 3 2.7"/>',
		folder: '<path d="M2.1 4.6c0-.8.6-1.4 1.4-1.4h2.9l1.4 1.7h4.8c.8 0 1.4.6 1.4 1.4v5.2c0 .8-.6 1.4-1.4 1.4H3.5c-.8 0-1.4-.6-1.4-1.4V4.6Z"/>',
		'folder-open': '<path d="M2.1 5.3V4.6c0-.8.6-1.4 1.4-1.4h2.9l1.4 1.7h4.4c.8 0 1.4.6 1.4 1.4v.8"/><path d="M2.6 6.7h11.6c.6 0 1.1.5 1 1.2l-.8 4.2c-.1.7-.8 1.2-1.5 1.2H3.5c-.8 0-1.4-.7-1.3-1.5l.5-4c.1-.7.7-1.1 1.4-1.1Z"/>',
		'chevron-right': '<path d="M6 3.5 10.5 8 6 12.5"/>',
		refresh: '<path d="M13.4 8a5.4 5.4 0 1 1-1.6-3.8"/><path d="M13.6 2.6v2.7h-2.7"/>',
		collapse: '<path d="M4.2 6.1 8 2.5l3.8 3.6M4.2 9.9 8 13.5l3.8-3.6"/>',
		save: '<path d="M2.4 2.4h8.6l2.6 2.6v8.6H2.4V2.4Z"/><path d="M4.6 2.4v3.4h5.6V2.4"/><path d="M4.6 13.6V9.3h6.8v4.3"/>',
		globe: '<circle cx="8" cy="8" r="5.6"/><path d="M2.4 8h11.2M8 2.4c1.5 1.5 2.4 3.4 2.4 5.6S9.5 12.1 8 13.6C6.5 12.1 5.6 10.2 5.6 8S6.5 3.9 8 2.4Z"/>',
		target: '<circle cx="8" cy="8" r="3.6"/><path d="M8 1.6v2.8M8 11.6v2.8M1.6 8h2.8M11.6 8h2.8"/>',
		more: '<circle cx="3.5" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="12.5" cy="8" r="1.1" fill="currentColor" stroke="none"/>',
		flash: '<path d="M9.2 1.4 3.6 8.7h3.3l-.8 5.9 5.7-7.5H8.5l.7-5.7Z" fill="currentColor" stroke="none"/>',
		debug: '<circle cx="8" cy="8.4" r="3"/><path d="M8 5.4V2.4M5.6 6.4 3.8 5.1M10.4 6.4l1.8-1.3M5 8.4H2.2M11 8.4h2.8M5.6 10.5l-1.6 1.3M10.4 10.5l1.6 1.3M8 11.4v2.2"/>',
		hammer: '<path d="M8 2.2v7.4M5.2 4.9 8 2.1l2.8 2.8M3.4 9.9h9.2v3.4H3.4z"/>',
		compile: '<path d="M3.1 8.6v5h9.8v-5"/><path d="M3.1 8.6 1.7 6h3.6"/><path d="M12.9 8.6 14.3 6h-3.6"/><path d="M8 1.6v7.8"/><path d="M6.2 7.6 8 9.4l1.8-1.8"/>',
		play: '<path d="M5.1 2.9 12.3 8l-7.2 5.1V2.9Z" fill="currentColor" stroke="none"/>',
		plug: '<path d="M6 2.1v3.2M10 2.1v3.2M4.5 5.3h7v2a3.5 3.5 0 0 1-7 0v-2ZM8 10.8v3.1"/>',
		chip: '<rect x="4.2" y="4.2" width="7.6" height="7.6" rx="1.3"/><path d="M6.3 2.2v1.6M9.7 2.2v1.6M6.3 12.2v1.6M9.7 12.2v1.6M2.2 6.3h1.6M2.2 9.7h1.6M12.2 6.3h1.6M12.2 9.7h1.6"/>',
		layers: '<path d="M8 2.2 13.8 5 8 7.8 2.2 5 8 2.2ZM2.6 8 8 10.6 13.4 8M2.6 10.9 8 13.5l5.4-2.6"/>',
		sliders: '<path d="M5 2.2v3.2M5 6.8v7M11 2.2v7M11 10.6v3.2"/><circle cx="5" cy="5.9" r="1.3"/><circle cx="11" cy="9.7" r="1.3"/>',
		gear: '<path d="M6.9 1.8h2.2l.4 1.6 1.4.8 1.5-.6 1.1 1.9-.9 1.3v1.6l.9 1.3-1.1 1.9-1.5-.6-1.4.8-.4 1.6H6.9l-.4-1.6-1.4-.8-1.5.6L2.5 10l.9-1.3V7.1L2.5 5.8l1.1-1.9 1.5.6 1.4-.8.4-1.6Z"/><circle cx="8" cy="8" r="2.1"/>',
		external: '<path d="M6.2 3.2H3.5c-.6 0-1 .4-1 1v8.3c0 .6.4 1 1 1h8.3c.6 0 1-.4 1-1V9.8"/><path d="M9.2 2.2h4.6v4.6M13.5 2.5 7.8 8.2"/>',
		plus: '<path d="M8 3v10M3 8h10"/>'
	};

	const treeElement = document.getElementById('tree');
	const explorerEmptyElement = document.getElementById('explorer-empty');
	const explorerBodyElement = treeElement.parentElement;
	const workspaceNameElement = document.getElementById('workspace-name');
	const revealButton = document.getElementById('reveal-active');
	const collapseButton = document.getElementById('collapse-all');
	const refreshButton = document.getElementById('refresh');
	const languageButton = document.getElementById('language-button');
	const moreButton = document.getElementById('more-actions');
	const layoutElement = document.querySelector('.layout');
	const layoutDividers = Array.from(document.querySelectorAll('.divider'));
	const resizableSections = [
		document.querySelector('.panel--explorer'),
		document.querySelector('.panel--tools'),
		document.querySelector('.panel--settings')
	];
	const MIN_SECTION_HEIGHTS = [64, 96, 72];
	const flashRow = document.getElementById('flash-row');
	const targetValueElement = document.getElementById('target-value');
	const toolchainValueElement = document.getElementById('toolchain-value');
	const presetValueElement = document.getElementById('preset-value');
	const flashValueElement = document.getElementById('flash-value');
	const targetRow = document.getElementById('target-row');
	const toolchainRow = document.getElementById('toolchain-row');
	const presetRow = document.getElementById('preset-row');
	const toolButtons = Array.from(document.querySelectorAll('[data-requires-workspace="true"]'));

	const savedState = vscode.getState() || {};
	const savedExpanded = Array.isArray(savedState.expanded) ? savedState.expanded : null;
	const bootLocale = window.__MODERON_I18N || { language: 'en', strings: {} };
	const bootLayout = window.__MODERON_LAYOUT || null;

	const state = {
		generation: 0,
		initialized: false,
		roots: [],
		nodes: new Map(),
		children: new Map(),
		expanded: new Set(),
		loading: new Set(),
		errors: new Map(),
		pending: new Map(),
		activePath: null,
		activeAncestors: [],
		hasWorkspace: false,
		workspaceName: '',
		settings: null,
		locale: bootLocale
	};

	function post(message) {
		vscode.postMessage(message);
	}

	function saveWebviewState() {
		vscode.setState({ expanded: Array.from(state.expanded) });
	}

	function svgMarkup(name) {
		return '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.file) + '</svg>';
	}

	function hydrateIcons() {
		document.querySelectorAll('[data-icon]').forEach((element) => {
			element.innerHTML = svgMarkup(element.getAttribute('data-icon'));
		});
	}

	function createIcon(name, extraClass) {
		const element = document.createElement('span');
		element.className = 'icon' + (extraClass ? ' ' + extraClass : '');
		element.setAttribute('aria-hidden', 'true');
		element.innerHTML = svgMarkup(name);
		return element;
	}

	function t(key, variables) {
		const strings = state.locale && state.locale.strings ? state.locale.strings : {};
		let template = strings[key];
		if (typeof template !== 'string') {
			return key;
		}
		if (variables) {
			template = template.replace(/\{(\w+)\}/g, (match, name) => (
				Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : match
			));
		}
		return template;
	}

	function applyLocale() {
		document.documentElement.lang = state.locale.language || 'en';
		document.querySelectorAll('[data-i18n]').forEach((element) => {
			element.textContent = t(element.getAttribute('data-i18n'));
		});
		document.querySelectorAll('[data-i18n-title]').forEach((element) => {
			element.setAttribute('title', t(element.getAttribute('data-i18n-title')));
		});
		document.querySelectorAll('[data-i18n-aria-label]').forEach((element) => {
			element.setAttribute('aria-label', t(element.getAttribute('data-i18n-aria-label')));
		});
		updateSettingsUi();
		updateChrome();
		renderTree();
	}

	function normalizeLayout(layout) {
		if (!layout || typeof layout !== 'object') {
			return null;
		}
		const heights = [layout.explorer, layout.tools, layout.settings].map(Number);
		if (!heights.every((height) => Number.isFinite(height) && height > 0)) {
			return null;
		}
		const total = heights[0] + heights[1] + heights[2];
		return total > 0
			? { explorer: heights[0] / total, tools: heights[1] / total, settings: heights[2] / total }
			: null;
	}

	function applyLayout(layout) {
		const normalized = normalizeLayout(layout);
		if (!normalized) {
			layoutElement.style.gridTemplateRows = '';
			return;
		}
		layoutElement.style.gridTemplateRows = `${normalized.explorer}fr 1px ${normalized.tools}fr 1px ${normalized.settings}fr`;
	}

	function applySectionHeights(heights) {
		const total = heights[0] + heights[1] + heights[2];
		if (total <= 0) {
			return;
		}
		layoutElement.style.gridTemplateRows = `${heights[0] / total}fr 1px ${heights[1] / total}fr 1px ${heights[2] / total}fr`;
	}

	function getSectionHeights() {
		return resizableSections.map((element) => element.getBoundingClientRect().height);
	}

	function wireResizeHandles() {
		layoutDividers.forEach((divider, index) => {
			let drag = null;

			const finishDrag = (event) => {
				if (!drag || event.pointerId !== drag.pointerId) {
					return;
				}
				const heights = drag.lastHeights || getSectionHeights();
				const total = heights[0] + heights[1] + heights[2];
				if (total > 0) {
					post({
						type: 'saveLayout',
						layout: {
							explorer: Number((heights[0] / total).toFixed(6)),
							tools: Number((heights[1] / total).toFixed(6)),
							settings: Number((heights[2] / total).toFixed(6))
						}
					});
				}
				divider.classList.remove('is-resizing');
				document.body.classList.remove('is-resizing');
				try {
					if (divider.hasPointerCapture && divider.hasPointerCapture(event.pointerId)) {
						divider.releasePointerCapture(event.pointerId);
					}
				} catch (error) {
					// Pointer capture may already be released.
				}
				drag = null;
			};

			divider.addEventListener('pointerdown', (event) => {
				if (event.button !== 0 || !resizableSections.every(Boolean)) {
					return;
				}
				const heights = getSectionHeights();
				const total = heights[0] + heights[1] + heights[2];
				const minimumTotal = MIN_SECTION_HEIGHTS.reduce((sum, height) => sum + height, 0);
				if (total < minimumTotal) {
					return;
				}
				event.preventDefault();
				drag = {
					index,
					pointerId: event.pointerId,
					startY: event.clientY,
					startHeights: heights,
					lastHeights: heights.slice()
				};
				try {
					divider.setPointerCapture(event.pointerId);
				} catch (error) {
					// Pointer capture is best-effort.
				}
				divider.classList.add('is-resizing');
				document.body.classList.add('is-resizing');
			});

			divider.addEventListener('pointermove', (event) => {
				if (!drag || event.pointerId !== drag.pointerId) {
					return;
				}
				event.preventDefault();
				const heights = drag.startHeights.slice();
				const deltaY = event.clientY - drag.startY;
				if (index === 0) {
					const pair = heights[0] + heights[1];
					heights[0] = Math.min(Math.max(heights[0] + deltaY, MIN_SECTION_HEIGHTS[0]), pair - MIN_SECTION_HEIGHTS[1]);
					heights[1] = pair - heights[0];
				} else {
					const pair = heights[1] + heights[2];
					heights[1] = Math.min(Math.max(heights[1] + deltaY, MIN_SECTION_HEIGHTS[1]), pair - MIN_SECTION_HEIGHTS[2]);
					heights[2] = pair - heights[1];
				}
				drag.lastHeights = heights.slice();
				applySectionHeights(heights);
			});

			divider.addEventListener('pointerup', finishDrag);
			divider.addEventListener('pointercancel', finishDrag);
		});
	}

	function isUnderRoot(candidate, root) {
		return candidate === root ||
			candidate.startsWith(root + '/') ||
			candidate.startsWith(root + '\\');
	}

	function resolvePending(directory, success) {
		const pending = state.pending.get(directory);
		if (pending) {
			state.pending.delete(directory);
			pending.resolve(success);
		}
	}

	function requestDirectory(directory) {
		if (!directory) {
			return Promise.resolve(false);
		}
		if (state.children.has(directory)) {
			return Promise.resolve(true);
		}
		if (state.pending.has(directory)) {
			return state.pending.get(directory).promise;
		}
		let resolve;
		const promise = new Promise((resolver) => {
			resolve = resolver;
		});
		state.pending.set(directory, { promise, resolve });
		state.loading.add(directory);
		state.errors.delete(directory);
		post({ type: 'readDir', path: directory, generation: state.generation });
		renderTree();
		return promise;
	}

	function filePresentation(name) {
		const lower = name.toLowerCase();
		const extension = lower.includes('.') ? lower.split('.').pop() : '';
		if (lower === 'packageinfo.es' || extension === 'es') {
			return { icon: 'file-code', className: 'tree-icon--es' };
		}
		if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(extension)) {
			return { icon: 'image', className: 'tree-icon--image' };
		}
		if (['md', 'txt', 'log'].includes(extension)) {
			return { icon: 'file-text', className: 'tree-icon--text' };
		}
		if (['json', 'jsonc', 'yml', 'yaml', 'xml', 'html', 'css', 'js', 'ts', 'c', 'cpp', 'h'].includes(extension)) {
			return { icon: 'file-code', className: 'tree-icon--file' };
		}
		return { icon: 'file', className: 'tree-icon--file' };
	}

	function createNoteRow(text, depth, kind, title) {
		const row = document.createElement('div');
		row.className = 'tree-note' + (kind === 'error' ? ' tree-note--error' : '');
		row.setAttribute('role', 'none');
		row.style.paddingLeft = (6 + depth * 12 + 16) + 'px';
		if (kind === 'loading') {
			const spinner = document.createElement('span');
			spinner.className = 'spinner';
			spinner.setAttribute('aria-hidden', 'true');
			row.appendChild(spinner);
		}
		const label = document.createElement('span');
		label.textContent = text;
		row.appendChild(label);
		if (title) {
			row.title = title;
		}
		return row;
	}

	function renderNode(node, depth, fragment) {
		if (!node) {
			return;
		}
		const isDirectory = Boolean(node.isDirectory);
		const isExpanded = isDirectory && state.expanded.has(node.path);
		const row = document.createElement('button');
		row.type = 'button';
		row.className = 'tree-row' +
			(node.isRoot ? ' tree-root' : '') +
			(isExpanded ? ' is-expanded' : '') +
			(node.path === state.activePath ? ' is-active' : '');
		row.dataset.path = node.path;
		row.setAttribute('role', 'treeitem');
		row.setAttribute('aria-level', String(depth + 1));
		if (isDirectory) {
			row.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
		}
		row.title = node.path;
		row.style.paddingLeft = (6 + depth * 12) + 'px';

		if (isDirectory) {
			row.appendChild(createIcon('chevron-right', 'tree-chevron'));
		} else {
			const spacer = document.createElement('span');
			spacer.className = 'tree-spacer';
			row.appendChild(spacer);
		}

		if (isDirectory) {
			row.appendChild(createIcon('folder', 'tree-icon tree-icon--folder'));
		} else {
			const presentation = filePresentation(node.name);
			row.appendChild(createIcon(presentation.icon, 'tree-icon ' + presentation.className));
		}

		const label = document.createElement('span');
		label.className = 'tree-name';
		label.textContent = node.name;
		row.appendChild(label);
		fragment.appendChild(row);

		if (!isDirectory || !isExpanded) {
			return;
		}

		const children = state.children.get(node.path);
		if (state.loading.has(node.path)) {
			fragment.appendChild(createNoteRow(t('loading'), depth + 1, 'loading'));
			return;
		}
		if (state.errors.has(node.path)) {
			fragment.appendChild(createNoteRow(t('unreadableFolder'), depth + 1, 'error', state.errors.get(node.path)));
			return;
		}
		if (!children) {
			fragment.appendChild(createNoteRow(t('loading'), depth + 1, 'loading'));
			return;
		}
		if (children.length === 0) {
			fragment.appendChild(createNoteRow(t('emptyFolder'), depth + 1, 'empty'));
			return;
		}
		for (const child of children) {
			renderNode(state.nodes.get(child.path) || child, depth + 1, fragment);
		}
	}

	function renderTree() {
		const activeElement = document.activeElement;
		let focusedPath = null;
		if (activeElement && treeElement.contains(activeElement)) {
			const focusedRow = activeElement.closest ? activeElement.closest('.tree-row') : null;
			if (focusedRow) {
				focusedPath = focusedRow.dataset.path;
			}
		}
		const scrollTop = explorerBodyElement ? explorerBodyElement.scrollTop : 0;
		const fragment = document.createDocumentFragment();
		if (state.hasWorkspace) {
			for (const root of state.roots) {
				renderNode(root, 0, fragment);
			}
		}
		treeElement.replaceChildren(fragment);
		if (explorerBodyElement) {
			explorerBodyElement.scrollTop = scrollTop;
		}
		if (focusedPath) {
			focusTreeRow(focusedPath);
		}
	}

	function focusTreeRow(targetPath) {
		const row = Array.from(treeElement.querySelectorAll('.tree-row'))
			.find((element) => element.dataset.path === targetPath);
		if (row) {
			row.focus({ preventScroll: true });
		}
	}

	function updateChrome() {
		workspaceNameElement.textContent = state.workspaceName || '';
		workspaceNameElement.title = state.workspaceName || '';
		treeElement.hidden = !state.hasWorkspace;
		explorerEmptyElement.hidden = state.hasWorkspace;
		refreshButton.disabled = !state.hasWorkspace;
		collapseButton.disabled = !state.hasWorkspace || state.expanded.size === 0;
		revealButton.disabled = !state.hasWorkspace || !state.activePath;

		for (const button of toolButtons) {
			button.disabled = !state.hasWorkspace;
			const titleKey = button.getAttribute('data-i18n-title');
			button.title = state.hasWorkspace
				? (titleKey ? t(titleKey) : button.title)
				: t('toolsDisabled');
		}
	}

	function updateSettingsUi() {
		const settings = state.settings || {};
		const target = settings.target;

		if (target && target.name) {
			targetValueElement.textContent = target.name;
			targetValueElement.classList.remove('is-missing');
			targetRow.title = t('targetTitleCurrent', {
				value: target.name + (target.description ? ' — ' + target.description : '')
			});
		} else {
			targetValueElement.textContent = t('notSelected');
			targetValueElement.classList.add('is-missing');
			targetRow.title = t('selectTargetDevice');
		}

		const toolchain = settings.toolchain;
		if (toolchain && (toolchain.version || toolchain.label)) {
			const label = toolchain.version ? 'v' + toolchain.version : toolchain.label;
			toolchainValueElement.textContent = label;
			toolchainValueElement.classList.remove('is-missing');
			toolchainRow.title = t('toolchainTitleCurrent', {
				value: label + (toolchain.label && toolchain.version ? ' (' + toolchain.label + ')' : '')
			});
		} else {
			toolchainValueElement.textContent = t('notInstalled');
			toolchainValueElement.classList.add('is-missing');
			toolchainRow.title = t('selectToolchain');
		}

		const preset = settings.preset || 'OpDebug';
		presetValueElement.textContent = preset;
		presetRow.title = t('presetTitleCurrent', { value: preset });

		const flash = settings.flash || {};
		const flashParts = [];
		if (flash.port) {
			flashParts.push(flash.port);
		}
		if (flash.baudrate) {
			flashParts.push(flash.baudrate + ' ' + t('baud'));
		}
		if (flashParts.length) {
			flashValueElement.textContent = flashParts.join(' · ');
			flashValueElement.classList.remove('is-missing');
			flashRow.title = t('flashTitleCurrent', { value: flashParts.join(', ') });
		} else {
			flashValueElement.textContent = t('notConfigured');
			flashValueElement.classList.add('is-missing');
			flashRow.title = t('openFlashSettings');
		}
	}

	function handleWorkspace(message) {
		const roots = Array.isArray(message.roots) ? message.roots : [];
		const previousRoots = new Set(state.roots.map((root) => root.path));

		state.generation += 1;
		for (const pending of state.pending.values()) {
			pending.resolve(false);
		}
		state.pending.clear();
		state.loading.clear();
		state.errors.clear();
		state.children.clear();
		state.roots = roots;
		state.nodes = new Map(roots.map((root) => [root.path, root]));
		state.workspaceName = message.workspaceName || '';
		state.hasWorkspace = Boolean(message.hasWorkspace && roots.length);

		const isUnderAnyRoot = (candidate) => roots.some((root) => isUnderRoot(candidate, root.path));
		if (!state.initialized) {
			if (savedExpanded) {
				for (const directory of savedExpanded) {
					if (isUnderAnyRoot(directory)) {
						state.expanded.add(directory);
					}
				}
			} else {
				for (const root of roots) {
					state.expanded.add(root.path);
				}
			}
			state.initialized = true;
		} else {
			for (const root of roots) {
				if (!previousRoots.has(root.path)) {
					state.expanded.add(root.path);
				}
			}
			state.expanded = new Set(Array.from(state.expanded).filter(isUnderAnyRoot));
		}
		state.expanded = new Set(Array.from(state.expanded).filter(isUnderAnyRoot));
		saveWebviewState();
		updateChrome();
		renderTree();
		for (const directory of state.expanded) {
			requestDirectory(directory);
		}
	}

	function handleDirectory(message) {
		if (message.generation !== state.generation) {
			return;
		}
		const directory = message.path;
		const entries = Array.isArray(message.entries) ? message.entries : [];
		state.children.set(directory, entries);
		for (const entry of entries) {
			state.nodes.set(entry.path, entry);
		}
		state.loading.delete(directory);
		state.errors.delete(directory);
		resolvePending(directory, true);
		renderTree();
	}

	function handleDirectoryError(message) {
		if (message.generation !== state.generation) {
			return;
		}
		const directory = message.path;
		state.loading.delete(directory);
		state.errors.set(directory, message.message || t('unreadableFolder'));
		resolvePending(directory, false);
		renderTree();
	}

	function handleActive(message) {
		state.activePath = message.path || null;
		state.activeAncestors = Array.isArray(message.ancestors) ? message.ancestors : [];
		updateChrome();
		renderTree();
	}

	function handleSettings(message) {
		state.settings = message.settings || {};
		updateSettingsUi();
	}

	function handleLocale(message) {
		state.locale = {
			language: message.language || 'en',
			strings: message.strings || {}
		};
		applyLocale();
	}

	function toggleDirectory(directory) {
		if (state.expanded.has(directory)) {
			state.expanded.delete(directory);
			saveWebviewState();
			updateChrome();
			renderTree();
			return;
		}
		state.expanded.add(directory);
		saveWebviewState();
		updateChrome();
		requestDirectory(directory);
		renderTree();
	}

	async function revealActiveFile() {
		if (!state.hasWorkspace || !state.activePath) {
			return;
		}
		for (const directory of state.activeAncestors) {
			state.expanded.add(directory);
		}
		saveWebviewState();
		updateChrome();
		renderTree();
		await Promise.all(state.activeAncestors.map((directory) => requestDirectory(directory)));
		renderTree();
		const activeRow = Array.from(treeElement.querySelectorAll('.tree-row'))
			.find((row) => row.dataset.path === state.activePath);
		if (activeRow) {
			activeRow.scrollIntoView({ block: 'nearest' });
			focusTreeRow(state.activePath);
		}
	}

	function wireEvents() {
		wireResizeHandles();

		window.addEventListener('message', (event) => {
			const message = event.data;
			if (!message || typeof message.type !== 'string') {
				return;
			}
			switch (message.type) {
				case 'workspace':
					handleWorkspace(message);
					break;
				case 'dir':
					handleDirectory(message);
					break;
				case 'dirError':
					handleDirectoryError(message);
					break;
				case 'active':
					handleActive(message);
					break;
				case 'settings':
					handleSettings(message);
					break;
				case 'locale':
					handleLocale(message);
					break;
				default:
					break;
			}
		});

		treeElement.addEventListener('click', (event) => {
			const row = event.target.closest('.tree-row');
			if (!row) {
				return;
			}
			const node = state.nodes.get(row.dataset.path);
			if (!node) {
				return;
			}
			if (node.isDirectory) {
				if (event.detail > 1) {
					return;
				}
				toggleDirectory(node.path);
			} else {
				state.activePath = node.path;
				updateChrome();
				renderTree();
				post({ type: 'openFile', path: node.path });
			}
		});

		document.addEventListener('click', (event) => {
			const trigger = event.target.closest('[data-action]');
			if (!trigger || trigger.disabled) {
				return;
			}
			const action = trigger.getAttribute('data-action');
			if (action) {
				post({ type: 'execute', action });
			}
		});

		refreshButton.addEventListener('click', () => {
			refreshButton.classList.add('is-spinning');
			setTimeout(() => refreshButton.classList.remove('is-spinning'), 700);
			post({ type: 'refresh' });
		});

		collapseButton.addEventListener('click', () => {
			state.expanded.clear();
			saveWebviewState();
			updateChrome();
			renderTree();
		});

		revealButton.addEventListener('click', () => {
			revealActiveFile().catch((error) => console.error(error));
		});

		languageButton.addEventListener('click', () => {
			post({ type: 'selectLanguage' });
		});

		moreButton.addEventListener('click', () => {
			post({ type: 'more' });
		});

		flashRow.addEventListener('click', () => {
			post({ type: 'openSetting', query: 'eepl.eflash' });
		});
	}

	function init() {
		hydrateIcons();
		applyLayout(bootLayout);
		applyLocale();
		wireEvents();
		post({ type: 'ready' });
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init, { once: true });
	} else {
		init();
	}
})();
