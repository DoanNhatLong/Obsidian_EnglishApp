import assert from 'node:assert/strict';
import { gradeReading } from '../src/lib/readingQuiz.ts';

// ---------- small quiz ----------
const quiz = {
  id: 1,
  title: 'Test Quiz',
  source: 'unit-test',
  passage: [],
  groups: [
    {
      kind: 'tfng',
      from: 1,
      to: 2,
      instruction: '',
      items: [
        { number: 1, statement: 'Stmt 1', answer: 'TRUE' },
        { number: 2, statement: 'Stmt 2', answer: 'NOT GIVEN' },
      ],
    },
    {
      kind: 'summary',
      from: 3,
      to: 4,
      instruction: '',
      title: '',
      text: '',
      items: [
        { number: 3, answers: ['a young age', 'young age'] },
        { number: 4, answers: ['the monarch'] },
      ],
    },
    {
      kind: 'pick',
      from: 5,
      to: 7,
      instruction: '',
      options: [
        { letter: 'A', text: 'opt A' },
        { letter: 'B', text: 'opt B' },
        { letter: 'C', text: 'opt C' },
        { letter: 'D', text: 'opt D' },
        { letter: 'E', text: 'opt E' },
        { letter: 'F', text: 'opt F' },
      ],
      answers: ['B', 'C', 'F'],
    },
  ],
};

// ---------- helper ----------
function marksMap(result) {
  const map = new Map();
  for (const m of result.marks) map.set(m.number, m);
  return map;
}

// ---------- test 1: all correct ----------
const allCorrectAnswers = {
  '1': 'true',
  '2': 'not given',
  '3': '  Young   Age ',
  '4': 'the monarch',
  'pick-5': ['F', 'B', 'C'],
};
const resAll = gradeReading(quiz, allCorrectAnswers);
assert.strictEqual(resAll.total, 7);
assert.strictEqual(resAll.correct, 7);
for (let i = 1; i <= 7; i++) {
  assert.ok(marksMap(resAll).get(i).correct, `question ${i} should be correct`);
}

// ---------- test 2: empty answers ----------
const resEmpty = gradeReading(quiz, {});
assert.strictEqual(resEmpty.total, 7);
assert.strictEqual(resEmpty.correct, 0);
for (let i = 1; i <= 7; i++) {
  assert.ok(!marksMap(resEmpty).get(i).correct, `question ${i} should be wrong`);
}

// ---------- test 3: pick ["B","C","A"] ----------
const pickPartial = {
  '1': 'TRUE',
  '2': 'NOT GIVEN',
  '3': 'young age',
  '4': 'the monarch',
  'pick-5': ['B', 'C', 'A'],
};
const resPartial = gradeReading(quiz, pickPartial);
assert.strictEqual(resPartial.total, 7);
assert.strictEqual(resPartial.correct, 6);
const mapPartial = marksMap(resPartial);
assert.ok(mapPartial.get(5).correct, 'pick 5 should be correct');
assert.ok(mapPartial.get(6).correct, 'pick 6 should be correct');
assert.ok(!mapPartial.get(7).correct, 'pick 7 should be wrong');

// ---------- test 4: pick ["B","C","F","A"] ----------
const pickExtra = {
  '1': 'TRUE',
  '2': 'NOT GIVEN',
  '3': 'young age',
  '4': 'the monarch',
  'pick-5': ['B', 'C', 'F', 'A'],
};
const resExtra = gradeReading(quiz, pickExtra);
assert.strictEqual(resExtra.total, 7);
assert.strictEqual(resExtra.correct, 7);

// ---------- test 5: wrong summary answer ----------
const wrongSummary = {
  '1': 'TRUE',
  '2': 'NOT GIVEN',
  '3': 'incorrect answer',
  '4': 'the monarch',
  'pick-5': ['B', 'C', 'F'],
};
const resWrongSumm = gradeReading(quiz, wrongSummary);
assert.strictEqual(resWrongSumm.total, 7);
assert.strictEqual(resWrongSumm.correct, 6);
const mark3 = marksMap(resWrongSumm).get(3);
assert.ok(!mark3.correct, 'summary item 3 should be wrong');
assert.strictEqual(mark3.expected, 'a young age');

// final confirmation
console.log('reading quiz check passed');
