import type { EditorView } from '@codemirror/view';
import { Notice, Plugin } from 'obsidian';
import { closeSignal, highlighter } from './editor';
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
    this.addCommand({
      id: 'close-signal',
      name: 'Close or reopen signal',
      editorCallback: (editor) => {
        // @ts-expect-error
        const view = editor.cm as EditorView;
        if (!closeSignal(view)) new Notice('No signal to close or reopen on this line.');
      },
    });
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
