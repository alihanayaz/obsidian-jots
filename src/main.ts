import type { EditorView } from '@codemirror/view';
import { Plugin } from 'obsidian';
import { closeSignal, goToNextOpenSignal, highlighter } from './editor';
import { highlightRendered } from './reading';
import { applySettings, defaultSettings, type JotsSettings, JotsSettingTab } from './settings';

export default class JotsPlugin extends Plugin {
  settings: JotsSettings = defaultSettings();

  async onload(): Promise<void> {
    await this.loadSettings();
    this.addSettingTab(new JotsSettingTab(this.app, this));
    this.registerEvent(this.app.workspace.on('window-open', ({ doc }) => applySettings(doc, this.settings)));

    this.registerEditorExtension(highlighter);
    this.registerMarkdownPostProcessor(highlightRendered);
    this.addEditorCommand('close-signal', 'Close or reopen signal', closeSignal);
    this.addEditorCommand('next-open-signal', 'Go to next open signal', goToNextOpenSignal);
  }

  onunload(): void {
    this.applyToWindows(defaultSettings());
  }

  onExternalSettingsChange(): Promise<void> {
    return this.loadSettings();
  }

  async saveSettings(): Promise<void> {
    this.applyToWindows(this.settings);
    await this.saveData(this.settings);
  }

  private addEditorCommand(id: string, name: string, run: (view: EditorView) => void): void {
    this.addCommand({
      id,
      name,
      editorCallback: (editor) => {
        // @ts-expect-error
        run(editor.cm as EditorView);
      },
    });
  }

  private async loadSettings(): Promise<void> {
    this.settings = { ...defaultSettings(), ...((await this.loadData()) as Partial<JotsSettings> | null) };
    this.applyToWindows(this.settings);
  }

  private applyToWindows(settings: JotsSettings): void {
    const { workspace } = this.app;
    const windows = new Set([workspace.containerEl.ownerDocument]);
    workspace.iterateAllLeaves((leaf) => windows.add(leaf.view.containerEl.ownerDocument));
    for (const doc of windows) applySettings(doc, settings);
    workspace.updateOptions();
  }
}
