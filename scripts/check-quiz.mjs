import assert from 'node:assert/strict';
import { buildQuiz, gradeQuiz } from '../src/lib/quiz.ts';

// ---------- generate fake words ----------
const words = [];
for (let i = 1; i <= 60; i++) {
  words.push({
    word: `word${i}`,
    meaning: `meaning ${i}`,
    example:
      i <= 4
        ? 'No match here.'
        : `This is word${i} in a sentence.`,
  });
}

// helper to map meaning → word
const meaningToWord = new Map();
for (const w of words) {
  meaningToWord.set(w.meaning, w.word);
}
const firstFourWords = new Set(words.slice(0, 4).map((w) => w.word));

// ---------- repeat checks ----------
for (let run = 0; run < 20; run++) {
  const questions = buildQuiz(words);
  // 60 questions total
  assert.strictEqual(questions.length, 60);

  // count kinds
  const kindCount = { meaning: 0, typing: 0, blank: 0 };
  for (const q of questions) kindCount[q.kind]++;

  assert.strictEqual(kindCount.meaning, 20);
  assert.strictEqual(kindCount.typing, 20);
  assert.strictEqual(kindCount.blank, 20);

  // unique ids
  const ids = new Set();
  for (const q of questions) {
    assert.ok(!ids.has(q.id), `duplicate id ${q.id}`);
    ids.add(q.id);
  }

  // options validation and usage tracking
  const usage = new Map();
  for (const q of questions) {
    // option rules
    if (q.kind === 'meaning' || q.kind === 'blank') {
      assert.strictEqual(q.options.length, 4);
      assert.ok(q.options.includes(q.answer), 'answer missing from options');
      assert.strictEqual(new Set(q.options).size, 4, 'options not distinct');
    } else {
      // typing
      assert.strictEqual(q.options.length, 0);
    }

    // usage tracking
    let word;
    if (q.kind === 'meaning') {
      const w = meaningToWord.get(q.answer);
      assert.ok(w, `meaning answer not mapped: ${q.answer}`);
      word = w;
    } else {
      word = q.answer;
    }
    usage.set(word, (usage.get(word) ?? 0) + 1);

    // blank‑specific checks
    if (q.kind === 'blank') {
      assert.ok(q.prompt.includes('___'), 'blank prompt missing placeholder');
      const lowerPrompt = q.prompt.toLowerCase();
      const lowerAns = q.answer.toLowerCase();
      assert.ok(!lowerPrompt.includes(lowerAns), 'blank prompt contains answer');
      assert.ok(!firstFourWords.has(q.answer), 'first‑four word used in blank');
    }
  }

  // each word exactly once
  for (const w of words) {
    const cnt = usage.get(w.word) ?? 0;
    assert.strictEqual(cnt, 1, `word ${w.word} used ${cnt} times`);
  }

  // ---------- gradeQuiz tests ----------
  // all correct (typing answers with extra spaces & upper case)
  const allCorrect = {};
  for (const q of questions) {
    if (q.kind === 'typing') {
      allCorrect[q.id] = ` ${q.answer.toUpperCase()} `;
    } else {
      allCorrect[q.id] = q.answer;
    }
  }
  const resultAll = gradeQuiz(questions, allCorrect);
  assert.strictEqual(resultAll.correct, 60);
  assert.strictEqual(resultAll.wrong.length, 0);

  // empty answers
  const resultEmpty = gradeQuiz(questions, {});
  assert.strictEqual(resultEmpty.correct, 0);
  assert.strictEqual(resultEmpty.wrong.length, 60);

  // one wrong answer
  const oneWrong = { ...allCorrect };
  const firstQ = questions[0];
  oneWrong[firstQ.id] = 'wrong answer';
  const resultOneWrong = gradeQuiz(questions, oneWrong);
  assert.strictEqual(resultOneWrong.correct, 59);
  assert.strictEqual(resultOneWrong.wrong.length, 1);
  const kind = firstQ.kind;
  assert.strictEqual(
    resultOneWrong.byKind[kind].correct,
    resultAll.byKind[kind].correct - 1,
    `byKind ${kind} not decremented`
  );
}

// final confirmation
console.log('quiz check passed');
