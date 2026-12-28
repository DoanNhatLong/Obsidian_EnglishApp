import assert from 'node:assert/strict';
import { checkStructure } from '../src/lib/structure.ts';

// helper to fetch a row by step number
const getRow = (result, step) => result.rows.find(r => r.step === step);

// ---------- empty text ----------
{
  const result = checkStructure('');
  assert.strictEqual(result.written, 0);
  assert.strictEqual(result.extra, 0);
  assert.strictEqual(result.rows.length, 8);
  for (let i = 1; i <= 8; i++) {
    const row = getRow(result, i);
    assert.deepStrictEqual(row.sentence, null);
    assert.deepStrictEqual(row.issues, []);
  }
}

// ---------- perfect 8‑sentence essay ----------
{
  const essay = [
    "Nowadays, many people discuss school and home learning.",
    "In my opinion, parents teach more because they spend more time with children.",
    "The school environment provides structure.",
    "Home learning allows flexibility.",
    "For example, online resources can be accessed anytime.",
    "Students benefit from both approaches.",
    "Teachers can adapt lessons to individual needs.",
    "In conclusion, combining both methods yields the best results."
  ].join(' ');
  const result = checkStructure(essay);
  assert.strictEqual(result.written, 8);
  assert.strictEqual(result.extra, 0);
  for (let i = 1; i <= 8; i++) {
    const row = getRow(result, i);
    assert.notStrictEqual(row.sentence, null);
    assert.deepStrictEqual(row.issues, []);
  }
}

// ---------- personal language in step 1 ----------
{
  const essay = "I think school is good. In my opinion, it works because teachers care. Sentence three. Sentence four. For example, something. Sentence six. Sentence seven. In conclusion, final thought.";
  const result = checkStructure(essay);
  const row1 = getRow(result, 1);
  assert.deepStrictEqual(row1.issues, ["personal"]);
}

// ---------- missing opinion & reason in step 2 ----------
{
  const essay = "Sentence one. This sentence lacks opinion and reason. Sentence three. Sentence four. For example, something. Sentence six. Sentence seven. In conclusion, final thought.";
  const result = checkStructure(essay);
  const row2 = getRow(result, 2);
  assert.deepStrictEqual(row2.issues.sort(), ["noOpinion", "noReason"].sort());
}

// ---------- missing example & conclusion ----------
{
  const essay = [
    "Nowadays, many people discuss school and home learning.",
    "In my opinion, parents teach more because they spend more time with children.",
    "Sentence three.",
    "Sentence four.",
    "Sentence five without the required phrase.",
    "Sentence six.",
    "Sentence seven.",
    "Thus it is clear."
  ].join(' ');
  const result = checkStructure(essay);
  const row5 = getRow(result, 5);
  const row8 = getRow(result, 8);
  assert.deepStrictEqual(row5.issues, ["noExample"]);
  assert.deepStrictEqual(row8.issues, ["noConclusion"]);
}

// ---------- unfinished last piece in 3‑sentence text ----------
{
  const essay = "First sentence. Second sentence. Third sentence without end mark";
  const result = checkStructure(essay);
  const row3 = getRow(result, 3);
  assert.deepStrictEqual(row3.issues, ["noEnd"]);
  for (let i = 4; i <= 8; i++) {
    const row = getRow(result, i);
    assert.deepStrictEqual(row.sentence, null);
    assert.deepStrictEqual(row.issues, []);
  }
}

// ---------- longer than 8 sentences ----------
{
  const sentences = [
    "Sentence one.",
    "Sentence two.",
    "Sentence three.",
    "Sentence four.",
    "Sentence five.",
    "Sentence six.",
    "Sentence seven.",
    "Sentence eight.",
    "Sentence nine.",
    "Sentence ten."
  ];
  const essay = sentences.join(' ');
  const result = checkStructure(essay);
  assert.strictEqual(result.written, 10);
  assert.strictEqual(result.extra, 2);
  assert.strictEqual(result.rows.length, 8);
}

// final confirmation
console.log('structure check passed');
