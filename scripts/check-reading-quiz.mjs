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

// ---------- second quiz ----------
const quiz2 = {
  id: 2,
  title: 'Test Quiz 2',
  source: 'unit-test',
  passage: [],
  groups: [
    {
      kind: 'tfng',
      from: 14,
      to: 15,
      instruction: '',
      items: [
        { number: 14, statement: 'Stmt 14', answer: 'FALSE' },
        { number: 15, statement: 'Stmt 15', answer: 'TRUE' },
      ],
    },
    {
      kind: 'matching',
      from: 16,
      to: 17,
      instruction: '',
      people: [
        { letter: 'A', text: 'Person A' },
        { letter: 'B', text: 'Person B' },
        { letter: 'C', text: 'Person C' },
      ],
      items: [
        { number: 16, statement: 'Match 16', answer: 'B' },
        { number: 17, statement: 'Match 17', answer: 'A' },
      ],
    },
    {
      kind: 'choice',
      from: 18,
      to: 18,
      instruction: '',
      question: 'Choice question 18',
      options: [
        { letter: 'A', text: 'opt A' },
        { letter: 'B', text: 'opt B' },
        { letter: 'C', text: 'opt C' },
        { letter: 'D', text: 'opt D' },
      ],
      answer: 'B',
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

// ---------- test 6: all correct second quiz ----------
const allCorrectAnswers2 = {
  '14': 'false',
  '15': 'TRUE',
  '16': 'b',
  '17': 'a',
  '18': 'B',
};
const resAll2 = gradeReading(quiz2, allCorrectAnswers2);
assert.strictEqual(resAll2.total, 5);
assert.strictEqual(resAll2.correct, 5);
const mapAll2 = marksMap(resAll2);
assert.strictEqual(mapAll2.get(14).number, 14);
assert.strictEqual(mapAll2.get(18).number, 18);
assert.ok(mapAll2.get(14).correct, 'tfng 14 correct');
assert.ok(mapAll2.get(15).correct, 'tfng 15 correct');
assert.ok(mapAll2.get(16).correct, 'matching 16 correct');
assert.ok(mapAll2.get(17).correct, 'matching 17 correct');
assert.ok(mapAll2.get(18).correct, 'choice 18 correct');

// ---------- test 7: empty answers second quiz ----------
const resEmpty2 = gradeReading(quiz2, {});
assert.strictEqual(resEmpty2.total, 5);
assert.strictEqual(resEmpty2.correct, 0);
for (let i = 14; i <= 18; i++) {
  assert.ok(!marksMap(resEmpty2).get(i).correct, `question ${i} should be wrong`);
}

// ---------- test 8: wrong matching answer ----------
const wrongMatching = {
  '14': 'false',
  '15': 'TRUE',
  '16': 'c', // wrong, expected B
  '17': 'a',
  '18': 'B',
};
const resWrongMatch = gradeReading(quiz2, wrongMatching);
assert.strictEqual(resWrongMatch.total, 5);
assert.strictEqual(resWrongMatch.correct, 4);
const mapWrong = marksMap(resWrongMatch);
assert.ok(!mapWrong.get(16).correct, 'matching 16 should be wrong');
assert.strictEqual(mapWrong.get(16).expected, 'B');

// final confirmation
console.log('reading quiz check passed');
