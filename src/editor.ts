import { forceParsing, syntaxTree } from '@codemirror/language';
import type { EditorState } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, ViewPlugin, type ViewUpdate, WidgetType } from '@codemirror/view';
import { editorLivePreviewField, Notice } from 'obsidian';
import { BLOCK_END, classNames, createSymbol, findSignals, HIDDEN, isOpen, type Signal } from './signals';

const HIDDEN_TEXT = [
  'hmd-codeblock',
  'inline-code',
  'math',
  'hmd-frontmatter',
  'comment',
  'tag',
  'url',
  'hmd-internal-link',
];
const SINGLE_LINE = [
  'HyperMD-header',
  'HyperMD-table-row',
  'HyperMD-codeblock',
  'HyperMD-math',
  'HyperMD-frontmatter',
];
const CELL_END = ['hmd-table-sep'];

const NEW_BLOCK = /^[ \t>]*(?:$|[-*+][ \t]|\d+[.)][ \t])/;

export const highlighter = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = decorate(view);
    }

    update({ view }: ViewUpdate): void {
      this.decorations = decorate(view);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

function decorate(view: EditorView): DecorationSet {
  const { dom, state, visibleRanges } = view;
  const signals = new Map<number, Signal>();
  for (const { from, to } of visibleRanges) {
    for (const signal of signalsIn(state, from, to)) signals.set(signal.from, signal);
  }

  const showWords = dom.ownerDocument.body.hasClass('jots-words') && state.field(editorLivePreviewField, false);
  const decorations = [...signals.values()].flatMap((signal) => {
    const { from, to, symbol } = signal;
    const highlight = Decoration.mark({ class: classNames(signal), inclusive: true }).range(from, to);
    if (!showWords || isTouched(view, signal)) return highlight;
    const word = Decoration.replace({ widget: new SymbolWidget(signal) }).range(from, from + symbol.length);
    return [highlight, word];
  });
  return Decoration.set(decorations, true);
}

function isTouched({ hasFocus, state }: EditorView, { from, to }: Signal): boolean {
  return hasFocus && state.selection.ranges.some((range) => range.from <= to && range.to >= from);
}

class SymbolWidget extends WidgetType {
  constructor(private signal: Signal) {
    super();
  }

  eq({ signal }: SymbolWidget): boolean {
    return signal.word === this.signal.word;
  }

  toDOM(): HTMLElement {
    return createSymbol(this.signal);
  }

  ignoreEvent(): boolean {
    return false;
  }
}

export function closeSignal(view: EditorView): void {
  const { state } = view;
  const cursor = state.selection.main.head;
  const line = state.doc.lineAt(cursor);
  const distance = ({ from, to }: Signal): number => Math.max(from - cursor, cursor - to, 0);

  const [signal] = signalsIn(state, cursor, cursor)
    .filter(({ next, from }) => next && from >= line.from && from <= line.to)
    .sort((a, b) => distance(a) - distance(b) || b.from - a.from);
  if (!signal) {
    new Notice('No signal to close or reopen on this line.');
    return;
  }

  const { from, symbol, next } = signal;
  const changes = state.changes({ from, to: from + symbol.length, insert: next });
  view.dispatch({ changes, selection: state.selection.map(changes, 1) });
}

export function goToNextOpenSignal(view: EditorView): void {
  const { length } = view.state.doc;
  forceParsing(view, length, 1000);

  const cursor = view.state.selection.main.head;
  const ends = signalsIn(view.state, 0, length)
    .filter(isOpen)
    .map(({ to }) => to)
    .sort((a, b) => a - b);
  const next = ends.find((end) => end > cursor) ?? ends[0];
  if (!next) {
    new Notice('No open signals in this note.');
    return;
  }

  view.dispatch({ selection: { anchor: next }, effects: EditorView.scrollIntoView(next, { yMargin: 100 }) });
}

function signalsIn(state: EditorState, from: number, to: number): Signal[] {
  const { doc } = state;
  let first = doc.lineAt(from);
  while (first.number > 1 && !NEW_BLOCK.test(first.text)) first = doc.line(first.number - 1);
  let last = doc.lineAt(to);
  while (last.number < doc.lines && !NEW_BLOCK.test(last.text)) last = doc.line(last.number + 1);

  const start = first.from;
  return findSignals(readText(state, start, last.to)).map((signal) => ({
    ...signal,
    from: signal.from + start,
    to: signal.to + start,
  }));
}

function readText(state: EditorState, start: number, end: number): string {
  const { doc } = state;
  const chars = doc.sliceString(start, end).split('');
  const fill = (char: string, from: number, to: number): void => {
    chars.fill(char, Math.max(from - start, 0), Math.max(to - start, 0));
  };

  for (let line = doc.lineAt(end); line.from > start; line = doc.line(line.number - 1)) {
    if (NEW_BLOCK.test(line.text)) fill(BLOCK_END, line.from - 1, line.from);
  }
  syntaxTree(state).iterate({
    from: start,
    to: end,
    enter: ({ name, from, to }) => {
      const names = name.split('_');
      const isOneOf = (list: string[]): boolean => names.some((part) => list.includes(part));
      if (isOneOf(HIDDEN_TEXT)) fill(HIDDEN, from, to);
      if (isOneOf(CELL_END)) fill(BLOCK_END, from, to);
      if (isOneOf(SINGLE_LINE)) {
        fill(BLOCK_END, from - 1, from);
        fill(BLOCK_END, to, to + 1);
      }
    },
  });
  return chars.join('');
}
