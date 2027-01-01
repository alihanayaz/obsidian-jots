# JOTS for Obsidian

This plugin highlights [JOTS](https://github.com/alihanayaz/jots) signals in Obsidian notes. It covers all signals of JOTS v1.0.

Highlighting does not change the text of a note, and the signals stay readable without the plugin.

A note with signals, and the same note with **Show words** turned on:

![A note with highlighted signals, and the same note with words instead of signals](assets/notes.png)

## Features

- Signals are highlighted in Source mode, in Live Preview and in Reading view.
- Code, math, properties, link addresses and comments between `%%` are left out.
- A malformed signal, such as `word??`, is not highlighted. This makes a missing space or bracket easy to see.
- Closed signals, such as `??+` and `;;+`, are pale. Only `??-` stands out, because its statement is refuted.
- Signals can be shown as words, such as `(doubtful)` for `??`.

## Installation

The plugin is in the [community directory](https://community.obsidian.md/plugins/jots) and requires Obsidian 1.13 or later.

1. Open **Settings → Community plugins → Browse**.
2. Search for **JOTS**.
3. Select **Install**, then **Enable**.

## Commands

The plugin has two commands. In this demo, the two lines at the bottom explain each step:

![Moving to the open signals in a note and closing them one by one](assets/commands.gif)

**Close or reopen signal** gives a doubt or a question its next result. It changes the one nearest to the cursor, on the same line:

- `??` becomes `??+`, then `??-`, then `??` again.
- `(? source)` becomes `(?+ source)`, then `(?- source)`, then `(? source)` again.
- `;;` becomes `;;+`, then `;;` again.

**Go to next open signal** moves the cursor to the next `??`, `(?)` or `;;` in the note. After the last one, it starts again at the top.

Hotkeys can be set under **Settings → Hotkeys**.

## Settings

- **Style:** Subtle colors the signals. Strong also adds a background.
- **Show words:** shows words instead of signals in Live Preview and in Reading view. In Live Preview, the signal itself appears when the cursor touches it. This is off by default.
- **Highlighted signals:** a switch for each type of signal.
- **Colors:** a color for each type of signal. By default, the colors follow the theme.

## CSS

For other changes, a CSS snippet can use these classes and variables. All signals also have the class `jots-signal`, and `!!!` has `jots-high`.

| Signal | Class | Color |
|---|---|---|
| `!!`, `!!!` | `jots-weight` | `--jots-weight-color` |
| `??`, `(?)` | `jots-doubt` | `--jots-doubt-color` |
| `??+`, `(?+)` | `jots-confirmed` | `--jots-closed-color` |
| `??-`, `(?-)` | `jots-refuted` | `--jots-refuted-color` |
| `(+)` | `jots-support` | `--jots-support-color` |
| `(-)` | `jots-objection` | `--jots-objection-color` |
| `;;` | `jots-research` | `--jots-research-color` |
| `;;+` | `jots-researched` | `--jots-closed-color` |
| `(: text)` | `jots-comment` | `--jots-comment-color` |

## Development

- `npm install` installs the tools.
- `npm run build` creates `main.js`. `npm run dev` rebuilds it after each change.
- `npm test` checks the rules of JOTS.
- `npm run lint` checks the code against the guidelines of Obsidian.
- A version tag pushed to GitHub creates a draft release with the built files.

The rules of JOTS are in `src/signals.ts`. `src/editor.ts` applies them to the editor, and `src/reading.ts` to Reading view.
