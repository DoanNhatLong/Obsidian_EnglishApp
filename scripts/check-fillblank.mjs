import assert from 'node:assert/strict';
import {
  shuffle,
  placeWord,
  removeWord,
  isComplete,
  gradeAnswers,
} from '../src/lib/fillBlank.ts';

// shuffle
{
  const src = [1, 2, 3];
  const out = shuffle(src);
  assert.notStrictEqual(out, src);
  assert.deepStrictEqual(src, [1, 2, 3]);
  assert.deepStrictEqual([...out].sort(), [...src].sort());
}

// placeWord
{
  const empty = [null, null];
  const placed = placeWord(empty, 0, 'word');
  assert.deepStrictEqual(placed, ['word', null]);
  assert.deepStrictEqual(empty, [null, null]);

  // ignore filled blank
  const still = placeWord(placed, 0, 'other');
  assert.deepStrictEqual(still, placed);

  // ignore already placed word
  const sameWord = placeWord(placed, 1, 'word');
  assert.deepStrictEqual(sameWord, placed);

  // ignore out‑of‑range index
  const outOfRange = placeWord(placed, 5, 'new');
  assert.deepStrictEqual(outOfRange, placed);
}

// removeWord
{
  const before = ['word', null];
  const after = removeWord(before, 0);
  assert.deepStrictEqual(after, [null, null]);
  assert.deepStrictEqual(before, ['word', null]);
}

// isComplete
{
  assert.strictEqual(isComplete([]), false);
  assert.strictEqual(isComplete([null, 'a']), false);
  assert.strictEqual(isComplete(['a', 'b']), true);
}

// gradeAnswers
{
  const items = [
    { number: 1, sentence: 'a ___', answer: 'take up' },
    { number: 2, sentence: 'b ___', answer: 'give up' },
  ];
  const placements = ['Take up ', 'take up'];
  const { results, score } = gradeAnswers(items, placements);
  assert.deepStrictEqual(results, ['correct', 'wrong']);
  assert.strictEqual(score, 1);
}

console.log('fill-blank check passed');
