import { type App, PluginSettingTab, type SettingDefinitionItem } from 'obsidian';
import type JotsPlugin from './main';

const GROUPS = {
  weight: { name: 'Important', desc: '!! and !!!' },
  doubt: { name: 'Doubtful', desc: '?? and (? source)' },
  refuted: { name: 'Refuted', desc: '??- and (?- source)' },
  support: { name: 'Support', desc: '(+ reason)' },
  objection: { name: 'Objection', desc: '(- reason)' },
  research: { name: 'To research', desc: ';;' },
  closed: { name: 'Confirmed or researched', desc: '??+, (?+ source) and ;;+' },
  comment: { name: 'Comment', desc: '(: text)' },
};
type Group = keyof typeof GROUPS;
const KEYS = Object.keys(GROUPS) as Group[];

export interface JotsSettings {
  style: 'subtle' | 'strong';
  words: boolean;
  off: Partial<Record<Group, boolean>>;
  colors: Partial<Record<Group, string>>;
}

export const defaultSettings = (): JotsSettings => ({ style: 'subtle', words: false, off: {}, colors: {} });

export function applySettings({ body }: Document, { style, words, off, colors }: JotsSettings): void {
  body.classList.toggle('jots-strong', style === 'strong');
  body.classList.toggle('jots-words', words);
  for (const group of KEYS) {
    body.classList.toggle(`jots-off-${group}`, off[group] === true);
    body.style.setProperty(`--jots-${group}-color`, colors[group] ?? null);
  }
}

export class JotsSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private jots: JotsPlugin,
  ) {
    super(app, jots);
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: 'Style',
        desc: 'Subtle colors the signals. Strong also adds a background.',
        control: { type: 'dropdown', key: 'style', options: { subtle: 'Subtle', strong: 'Strong' } },
      },
      {
        name: 'Show words',
        desc: 'Show words instead of signals, such as (doubtful) for ??. In Live Preview, the signal itself appears when the cursor touches it.',
        control: { type: 'toggle', key: 'words' },
      },
      {
        type: 'group',
        heading: 'Highlighted signals',
        items: KEYS.map((group) => ({ ...GROUPS[group], control: { type: 'toggle', key: group } })),
      },
      {
        type: 'group',
        heading: 'Colors',
        items: KEYS.map((group) => ({
          name: GROUPS[group].name,
          visible: () => !this.jots.settings.off[group],
          render: (setting) => {
            const color = this.jots.settings.colors[group] ?? themeColor(this.app.workspace.containerEl, group);
            setting
              .addColorPicker((picker) =>
                picker.setValue(color).onChange((value) => this.setColor(group, value)),
              )
              .addExtraButton((button) =>
                button
                  .setIcon('rotate-ccw')
                  .setTooltip('Use the color of the theme')
                  .onClick(async () => {
                    await this.setColor(group, undefined);
                    this.update();
                  }),
              );
          },
        })),
      },
    ];
  }

  getControlValue(key: string): unknown {
    const { settings } = this.jots;
    return key === 'style' || key === 'words' ? settings[key] : !settings.off[key as Group];
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const { settings } = this.jots;
    if (key === 'style' || key === 'words') Object.assign(settings, { [key]: value });
    else settings.off[key as Group] = !value;
    await this.jots.saveSettings();
  }

  private async setColor(group: Group, color: string | undefined): Promise<void> {
    this.jots.settings.colors[group] = color;
    await this.jots.saveSettings();
  }
}

function themeColor(parent: HTMLElement, group: Group): string {
  const probe = parent.createSpan();
  probe.style.color = `var(--jots-${group}-color)`;
  const color = getComputedStyle(probe).color;
  probe.remove();
  const scale = color.startsWith('color') ? 255 : 1;
  const parts = color.match(/\d[\d.e-]*/g) ?? [];
  const hex = parts.slice(0, 3).map((part) => Math.round(Number(part) * scale).toString(16).padStart(2, '0'));
  return `#${hex.join('')}`;
}
