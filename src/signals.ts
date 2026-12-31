const SYMBOLS: Record<string, { kind: string; word: string; next?: string }> = {
  '!!': { kind: 'weight', word: 'important' },
  '!!!': { kind: 'weight', word: 'very important' },
  '??': { kind: 'doubt', word: 'doubtful', next: '??+' },
  '(?': { kind: 'doubt', word: 'doubtful', next: '(?+' },
  '??+': { kind: 'confirmed', word: 'confirmed', next: '??-' },
  '(?+': { kind: 'confirmed', word: 'confirmed', next: '(?-' },
  '??-': { kind: 'refuted', word: 'refuted', next: '??' },
  '(?-': { kind: 'refuted', word: 'refuted', next: '(?' },
  '(+': { kind: 'support', word: 'support' },
  '(-': { kind: 'objection', word: 'objection' },
  ';;': { kind: 'research', word: 'to research', next: ';;+' },
  ';;+': { kind: 'researched', word: 'researched', next: ';;' },
  '(:': { kind: 'comment', word: 'comment' },
};

export interface Signal {
  symbol: string;
  kind: string;
  word: string;
  next?: string;
  from: number;
  to: number;
}

export const HIDDEN = '\uE000';
export const BLOCK_END = '\uE001';

const SYMBOL = /(^|[ \n\uE001])((?:!!!?|\?\?[+-]?|;;\+?)(?=[ \n\uE001]|$)|\((?:\?[+-]?|[:+-])(?=[ \n)]))/g;
const LETTER_OR_DIGIT = /^[\p{L}\p{N}]/u;

export function findSignals(text: string): Signal[] {
  const signals: Signal[] = [];
  for (const { index, 1: space = '', 2: symbol = '' } of text.matchAll(SYMBOL)) {
    const meaning = SYMBOLS[symbol];
    const from = index + space.length;
    const to = symbol.startsWith('(') ? closingBracket(text, from) : from + symbol.length;
    if (!meaning || to === -1) continue;

    const { kind, next } = meaning;
    const rest = text.slice(from + symbol.length, to);
    const hasText = rest.trim().length > 1;
    if (kind === 'comment' && !hasText) continue;
    const word = `(${meaning.word}${hasText ? ':' : ''}${rest ? '' : ')'}`;
    signals.push({ symbol, kind, word, next, from, to });
  }
  return signals;
}

function closingBracket(text: string, from: number): number {
  let depth = 0;
  for (let i = from; i < text.length && text[i] !== BLOCK_END; i++) {
    if (text[i] === '(') depth++;
    if (text[i] === ')') depth--;
    if (depth === 0) return LETTER_OR_DIGIT.test(text.slice(i + 1, i + 3)) ? -1 : i + 1;
  }
  return -1;
}

export function isOpen({ kind }: Signal): boolean {
  return kind === 'doubt' || kind === 'research';
}

export function classNames({ kind, symbol }: Signal): string {
  return `jots-signal jots-${kind}${symbol === '!!!' ? ' jots-high' : ''}`;
}

export function createSymbol({ symbol, word }: Signal): HTMLElement {
  const span = createSpan({ cls: 'jots-symbol', attr: { 'data-word': word } });
  span.createSpan({ cls: 'jots-raw', text: symbol });
  return span;
}
