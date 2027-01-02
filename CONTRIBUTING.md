# Contributing

## Problems

Problems belong in an [issue](https://github.com/alihanayaz/obsidian-jots/issues). These details help to find the cause:

- A short example text that shows the problem.
- The view: Source mode, Live Preview or Reading view.
- The versions of Obsidian and the plugin, and the operating system.
- Whether the problem remains with the default theme and without other plugins.

## Suggestions

Suggestions also belong in an issue, before any code is written. The signals themselves are defined by [JOTS](https://github.com/alihanayaz/jots) and do not change.

## Development

The commands run with Node.js 24:

- `npm install` installs the tools.
- `npm run build` creates `main.js`. `npm run dev` rebuilds it after each change.
- `npm test` checks the rules of JOTS.
- `npm run lint` checks the code against the guidelines of Obsidian.

The last two have to pass before a pull request.

To try a build, copy `main.js`, `manifest.json` and `styles.css` to `.obsidian/plugins/jots` in a vault and reload Obsidian.

The rules of JOTS are in `src/signals.ts`, and their tests in `tests/signals.test.ts`. `src/editor.ts` applies the rules to the editor, and `src/reading.ts` to Reading view.

## Releases

1. Raise the version in `manifest.json` and commit it.
2. Push a tag with the same version. GitHub builds the files and creates a draft release.
3. Publish the draft.
4. Push the branch. Obsidian takes the version from it, so the release has to exist first.
