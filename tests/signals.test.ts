import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLOCK_END, findSignals, HIDDEN, isOpen } from '../src/signals.ts';

const find = (text: string): string[] => findSignals(text).map(({ kind, from, to }) => `${kind} ${text.slice(from, to)}`);

function close(text: string): string {
  const signal = findSignals(text).find(({ next }) => next);
  return signal ? text.slice(0, signal.from) + signal.next + text.slice(signal.from + signal.symbol.length) : text;
}

test('the examples of JOTS v1.0', () => {
  const examples: [string, string[]][] = [
    ['Anaximander saw the Earth as floating free in space !! (: Popper admired this idea)', ['weight !!', 'comment (: Popper admired this idea)']],
    ['_The starry heavens above me and the moral law within me_ !!! (: Kant, 1788)', ['weight !!!', 'comment (: Kant, 1788)']],
    ['Thales gave the first mathematical proof ?? (: none of his writings survive)', ['doubt ??', 'comment (: none of his writings survive)']],
    ['Socrates said _I know that I know nothing_ (? wording)', ['doubt (? wording)']],
    ['Democritus taught that the world is made of atoms ??+ (: Aristotle reports it)', ['confirmed ??+', 'comment (: Aristotle reports it)']],
    ['Xenophanes (?+ fragment 34) held that human knowledge is only guesswork', ['confirmed (?+ fragment 34)']],
    ['All swans are white ??- (: black swans live in Australia)', ['refuted ??-', 'comment (: black swans live in Australia)']],
    ['_Survival of the fittest_ means that the strongest (?- the best adapted) survive', ['refuted (?- the best adapted)']],
    ['Science began with the search for the _arche_ (+ natural causes replaced myths)', ['support (+ natural causes replaced myths)']],
    ['Everything can be doubted (- the doubt itself cannot)', ['objection (- the doubt itself cannot)']],
    ['Why did Greek philosophy begin in Miletus? ;;', ['research ;;']],
    ['Who coined the word _biosphere_? ;;+ (: Eduard Suess, 1875)', ['researched ;;+', 'comment (: Eduard Suess, 1875)']],
    ['Newton explained how bodies attract each other, but not why (: _hypotheses non fingo_)', ['comment (: _hypotheses non fingo_)']],
    ['_Apeiron_ means infinite (? or indefinite) ;;', ['doubt (? or indefinite)', 'research ;;']],
    ['All things are one !! ?? ;; (: Heraclitus (fragment 50))', ['weight !!', 'doubt ??', 'research ;;', 'comment (: Heraclitus (fragment 50))']],
  ];
  for (const [text, expected] of examples) assert.deepEqual(find(text), expected);
});

test('the correct and incorrect forms of JOTS v1.0', () => {
  assert.deepEqual(find('Atlantis existed. ??'), ['doubt ??']);
  assert.deepEqual(find('Atlantis existed ??.'), []);
  assert.deepEqual(find('Atlantis existed??'), []);
  assert.deepEqual(find('x (- no evidence)'), ['objection (- no evidence)']);
  assert.deepEqual(find('x (-no evidence)'), []);
  assert.deepEqual(find('x (: see [the text](https://example.org))'), ['comment (: see [the text](https://example.org))']);
  assert.deepEqual(find('x (:)'), []);
  assert.deepEqual(find('x (: )'), []);
  assert.deepEqual(find('Pythagoras (?), or his students'), ['doubt (?)']);
  assert.deepEqual(find('Pythagoras (?)or his students'), []);
  assert.deepEqual(find('Pythagoras(?), or his students'), []);
});

test('other forms are not signals', () => {
  for (const text of ['a ???', 'a ;;-', 'a (!)', 'a !', 'a !!!!', 'a ?!', 'a ;', 'a (?? b)', 'a ??+-', 'a\u00A0??', 'a\t??']) {
    assert.deepEqual(find(text), [], text);
  }
});

test('signals without text', () => {
  assert.deepEqual(find('a (?) b (?+) c (?-) d (+) e (-)'), ['doubt (?)', 'confirmed (?+)', 'refuted (?-)', 'support (+)', 'objection (-)']);
});

test('bracketed text can be wrapped and nested, but has to be closed', () => {
  assert.deepEqual(find('a (: one\n  two) !!'), ['comment (: one\n  two)', 'weight !!']);
  assert.deepEqual(find('a (: one (? two) three)'), ['comment (: one (? two) three)', 'doubt (? two)']);
  assert.deepEqual(find('a (: one (two) !!'), ['weight !!']);
});

test('masked characters', () => {
  const hidden = HIDDEN.repeat(3);
  assert.deepEqual(find(`a (: see ${hidden} b)`), [`comment (: see ${hidden} b)`]);
  assert.deepEqual(find(`a !!${HIDDEN}`), []);
  assert.deepEqual(find(`a (: b${BLOCK_END}c)`), []);
  assert.deepEqual(find(`a ??${BLOCK_END};; b`), ['doubt ??', 'research ;;']);
});

test('the words of the signals', () => {
  const words = (text: string): string[] => findSignals(text).map(({ word }) => word);
  assert.deepEqual(words('a !! b !!! c ?? d ??+ e ??-'), ['(important)', '(very important)', '(doubtful)', '(confirmed)', '(refuted)']);
  assert.deepEqual(words('a ;; b ;;+'), ['(to research)', '(researched)']);
  assert.deepEqual(words('a (? source) b (?+ x) c (?- x)'), ['(doubtful:', '(confirmed:', '(refuted:']);
  assert.deepEqual(words('a (+ x) b (- x) c (: x)'), ['(support:', '(objection:', '(comment:']);
  assert.deepEqual(words('a (?) b (+) c (? )'), ['(doubtful', '(support', '(doubtful']);
});

test('open signals', () => {
  const open = (text: string): string[] => findSignals(text).filter(isOpen).map(({ symbol }) => symbol);
  assert.deepEqual(open('a ?? b (? x) c (?) d ;;'), ['??', '(?', '(?', ';;']);
  assert.deepEqual(open('a ??+ b ??- c (?+ x) d (?- x) e ;;+'), []);
  assert.deepEqual(open('a !! b !!! c (+ x) d (- x) e (: x)'), []);
});

test('closing a signal', () => {
  assert.equal(close('a ??'), 'a ??+');
  assert.equal(close('a ??+'), 'a ??-');
  assert.equal(close('a ??-'), 'a ??');
  assert.equal(close('a (?) b'), 'a (?+) b');
  assert.equal(close('a (? source) b'), 'a (?+ source) b');
  assert.equal(close('a (?+ source) b'), 'a (?- source) b');
  assert.equal(close('a (?- source) b'), 'a (? source) b');
  assert.equal(close('a ;; b'), 'a ;;+ b');
  assert.equal(close('a ;;+'), 'a ;;');
  assert.equal(close('a !! (: b) (+ c)'), 'a !! (: b) (+ c)');
});
