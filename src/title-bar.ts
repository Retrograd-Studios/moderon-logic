import * as vscode from 'vscode';

export const TITLE_COMMAND_PREFIX = 'moderonLogic.title';
export const LANGUAGE_CONTEXT_KEY = 'moderonLogicLangRu';
export const TITLE_LANGUAGES: string[] = ['en', 'ru'];

/**
 * One title-bar action. Each action is represented by two contributed commands
 * with the same icon and different titles. The editor/title menu shows the one
 * matching the sidebar language, so the tooltip follows the Moderon Logic
 * language setting.
 */
export interface TitleBarAction {
    key: string;
    icon: string;
    command: string;
}

export const TITLE_BAR_ACTIONS: TitleBarAction[] = [
    { key: 'buildAndFlash', icon: 'flash', command: 'eepl.command.buildAndFlash' },
    { key: 'compileProject', icon: 'compile', command: 'eepl.command.compileProject' },
    { key: 'runSimulator', icon: 'simulator', command: 'eepl.command.runSimulator' },
    { key: 'openFlasher', icon: 'loader', command: 'eepl.command.openFlasher' },
    { key: 'attach', icon: 'attach', command: 'eepl.command.attach' },
    { key: 'buildAndDebug', icon: 'build-debug', command: 'eepl.command.buildAndDebug' }
];

/**
 * Structural contract for the sidebar language provider used by the title bar.
 * The sidebar implementation can satisfy this without importing this module.
 */
export interface TitleBarLanguageProvider {
    language: string;
    onLanguageChanged(listener: (language: string) => void): vscode.Disposable;
}

export function titleCommandId(key: string, language: string): string {
    return `${TITLE_COMMAND_PREFIX}.${key}.${language}`;
}

export function updateTitleBarLanguage(language: string): Promise<void> {
    const isRussian = language === 'ru';
    return Promise.resolve()
        .then(() => vscode.commands.executeCommand<void>('setContext', LANGUAGE_CONTEXT_KEY, isRussian))
        .catch((error: unknown) => {
            console.error('[Moderon Logic] Failed to update title bar language:', error);
        });
}

export function registerTitleBar(
    context: vscode.ExtensionContext,
    provider: TitleBarLanguageProvider
): vscode.Disposable[] {
    const disposables: vscode.Disposable[] = [];

    for (const action of TITLE_BAR_ACTIONS) {
        for (const language of TITLE_LANGUAGES) {
            const id = titleCommandId(action.key, language);
            disposables.push(vscode.commands.registerCommand(id, (...args: unknown[]) =>
                vscode.commands.executeCommand(action.command, ...args)
            ));
        }
    }

    if (provider) {
        void updateTitleBarLanguage(provider.language);
        if (typeof provider.onLanguageChanged === 'function') {
            disposables.push(provider.onLanguageChanged((language) => {
                void updateTitleBarLanguage(language);
            }));
        }
    }

    context.subscriptions.push(...disposables);
    return disposables;
}
