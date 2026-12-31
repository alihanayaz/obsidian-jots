import { classNames, createSymbol, findSignals, HIDDEN } from './signals';

const HIDDEN_TEXT = 'code, pre, svg, .math, a.internal-link';
const INLINE = 'a:not(.footnote-backref), b, del, em, i, img, ins, kbd, mark, s, span, strong, sub, sup, u';

interface Piece {
  node: Text;
  from: number;
}

export function highlightRendered(element: HTMLElement): void {
  let text = '';
  let pieces: Piece[] = [];

  const visitChildren = (parent: Node): void => {
    for (const child of Array.from(parent.childNodes)) visit(child);
  };
  const visit = (node: Node): void => {
    if (node.instanceOf(Text)) {
      pieces.push({ node, from: text.length });
      text += node.data;
    } else if (node.instanceOf(Element)) {
      if (node.matches(HIDDEN_TEXT)) {
        text += HIDDEN;
      } else if (node.matches('br')) {
        text += '\n';
      } else if (node.matches(INLINE)) {
        text += HIDDEN;
        visitChildren(node);
        text += HIDDEN;
      } else {
        finishBlock();
        visitChildren(node);
        finishBlock();
      }
    }
  };
  const finishBlock = (): void => {
    highlightBlock(text, pieces);
    text = '';
    pieces = [];
  };

  visitChildren(element);
  finishBlock();
}

function highlightBlock(text: string, pieces: Piece[]): void {
  for (const signal of findSignals(text)) {
    split(pieces, signal.from);
    split(pieces, signal.to);
    for (const { node, from } of pieces) {
      if (from < signal.from || from >= signal.to) continue;
      const span = createSpan({ cls: classNames(signal) });
      node.replaceWith(span);
      span.append(node);
    }
    split(pieces, signal.from + signal.symbol.length);
    pieces.find(({ from }) => from === signal.from)?.node.replaceWith(createSymbol(signal));
  }
}

function split(pieces: Piece[], at: number): void {
  const index = pieces.findIndex(({ node, from }) => from < at && at < from + node.data.length);
  const piece = pieces[index];
  if (piece) pieces.splice(index + 1, 0, { node: piece.node.splitText(at - piece.from), from: at });
}
