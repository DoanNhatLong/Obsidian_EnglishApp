import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const VAULT_DIR = "D:/0 CS/English";
const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..");
const OUT_DIR = resolve(PROJECT_ROOT, "src/data/generated");

function ensureDir(dir) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function readUtf8(filePath) {
  return readFileSync(filePath, "utf8");
}

function cleanCell(text) {
  return text
    .replace(/[`*_]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanSentenceCell(text) {
  return text
    .replace(/[`*]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitRow(line) {
  const inner = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return inner.split("|").map(c => c.trim());
}

function isSeparatorRow(line) {
  const cells = splitRow(line);
  return cells.length >= 3 && cells.every(c => /^:?-{3,}:?$/.test(c));
}

function parseTable(lines, headingIdx, endIdx, tableName, unitNum, expectedCells, cellCleaner = cleanCell) {
  let headerIdx = -1;
  for (let i = headingIdx + 1; i < endIdx; i++) {
    if (lines[i].startsWith("|")) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) throw new Error(`Unit ${unitNum}: ${tableName}: header row not found`);

  const sepIdx = headerIdx + 1;
  if (sepIdx >= endIdx || !isSeparatorRow(lines[sepIdx])) {
    throw new Error(`Unit ${unitNum}: ${tableName}: separator row not found`);
  }

  const rows = [];
  let rowNum = 0;
  for (let i = sepIdx + 1; i < endIdx; i++) {
    const line = lines[i];
    if (!line.startsWith("|")) break;
    rowNum++;
    const cells = splitRow(line);
    if (cells.length !== expectedCells) {
      throw new Error(`Unit ${unitNum}: ${tableName}, row ${rowNum}: expected ${expectedCells} cells but found ${cells.length}`);
    }
    if (cells.some(c => c === "")) {
      throw new Error(`Unit ${unitNum}: ${tableName}, row ${rowNum}: empty cell`);
    }
    rows.push(cells.map(cellCleaner));
  }
  return { rows, headerIdx, sepIdx };
}

function parseVocabularyNote(content, unitNum) {
  const lines = content.split(/\r?\n/);
  if (!lines[0].startsWith("# Unit ")) {
    throw new Error(`Unit ${unitNum}: first line is not a unit heading`);
  }

  let topic = "";
  for (const line of lines) {
    if (line.startsWith("Topic:")) {
      topic = line.slice(6).trim();
      break;
    }
  }
  if (!topic) throw new Error(`Unit ${unitNum}: missing Topic line`);

  const keyIdx = lines.findIndex(l => l.startsWith("## Key words"));
  if (keyIdx === -1) throw new Error(`Unit ${unitNum}: missing Key words section`);
  const otherIdx = lines.findIndex(l => l.startsWith("## Other words"));
  if (otherIdx === -1) throw new Error(`Unit ${unitNum}: missing Other words section`);
  const notesIdx = lines.findIndex(l => l.startsWith("## Notes"));
  const endIdx = notesIdx === -1 ? lines.length : notesIdx;

  const keyEnd = otherIdx;
  const otherEnd = endIdx;

  const { rows: keyRows } = parseTable(lines, keyIdx, keyEnd, "Key words table", unitNum, 5);
  const { rows: otherRows } = parseTable(lines, otherIdx, otherEnd, "Other words table", unitNum, 5);

  if (keyRows.length !== 8) {
    throw new Error(`Unit ${unitNum}: Key words table: expected 8 rows but found ${keyRows.length}`);
  }
  if (otherRows.length !== 12) {
    throw new Error(`Unit ${unitNum}: Other words table: expected 12 rows but found ${otherRows.length}`);
  }

  const allRows = [...keyRows, ...otherRows];
  for (let i = 0; i < allRows.length; i++) {
    const num = Number(allRows[i][0]);
    if (num !== i + 1) {
      const table = i < 8 ? "Key words table" : "Other words table";
      const row = i < 8 ? i + 1 : i - 7;
      throw new Error(`Unit ${unitNum}: ${table}, row ${row}: expected # ${i + 1} but found ${num}`);
    }
  }

  return { topic, rows: allRows };
}

function parseReadingNote(content, unitNum) {
  const lines = content.split(/\r?\n/);
  if (!lines[0].startsWith("# Unit ")) {
    throw new Error(`Unit ${unitNum}: first line is not a unit heading`);
  }

  let topic = "";
  for (const line of lines) {
    if (line.startsWith("Topic:")) {
      topic = line.slice(6).trim();
      break;
    }
  }
  if (!topic) throw new Error(`Unit ${unitNum}: missing Topic line`);

  const wordsIdx = lines.findIndex(l => l.startsWith("## Words"));
  if (wordsIdx === -1) throw new Error(`Unit ${unitNum}: missing Words section`);
  const notesIdx = lines.findIndex(l => l.startsWith("## Notes"));
  const endIdx = notesIdx === -1 ? lines.length : notesIdx;

  const { rows } = parseTable(lines, wordsIdx, endIdx, "Words table", unitNum, 5);

  if (rows.length !== 20) {
    throw new Error(`Unit ${unitNum}: Words table: expected 20 rows but found ${rows.length}`);
  }

  for (let i = 0; i < rows.length; i++) {
    const num = Number(rows[i][0]);
    if (num !== i + 1) {
      throw new Error(`Unit ${unitNum}: Words table, row ${i + 1}: expected # ${i + 1} but found ${num}`);
    }
  }

  const wordSet = new Set();
  for (let i = 0; i < rows.length; i++) {
    const w = rows[i][1];
    if (wordSet.has(w)) {
      throw new Error(`Unit ${unitNum}: Words table, row ${i + 1}: Duplicate word "${w}"`);
    }
    wordSet.add(w);
  }

  return { topic, rows };
}

function parseOpinion(content, unitNum) {
  const lines = content.split(/\r?\n/);
  const level2Idx = lines.findIndex(l => l.startsWith("## Level 2"));
  if (level2Idx === -1) return undefined;

  const nextAfterLevel2 = lines.findIndex((l, i) => i > level2Idx && l.startsWith("## "));
  const level2EndIdx = nextAfterLevel2 === -1 ? lines.length : nextAfterLevel2;

  let question = "";
  for (let i = level2Idx + 1; i < level2EndIdx; i++) {
    const line = lines[i].trim();
    if (line && !line.startsWith("|")) {
      question = line;
      break;
    }
  }
  if (!question) {
    throw new Error(`Unit ${unitNum}: Exercises Level 2: question line not found`);
  }

  const { rows: l2Rows } = parseTable(lines, level2Idx, level2EndIdx, "Level 2 table", unitNum, 3, (cell, colIdx) => {
    if (colIdx === 2) return cleanSentenceCell(cell);
    return cleanCell(cell);
  });

  if (l2Rows.length !== 6) {
    throw new Error(`Unit ${unitNum}: Level 2 table: expected 6 rows but found ${l2Rows.length}`);
  }

  for (let i = 0; i < l2Rows.length; i++) {
    const num = Number(l2Rows[i][0]);
    if (num !== i + 1) {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${i + 1}: expected # ${i + 1} but found ${num}`);
    }
  }

  const agree = [];
  const disagree = [];
  const sentenceSet = new Set();

  for (let i = 0; i < l2Rows.length; i++) {
    const side = l2Rows[i][1].toLowerCase();
    if (side !== "agree" && side !== "disagree") {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${i + 1}: Side must be exactly "agree" or "disagree"`);
    }
    const sentence = l2Rows[i][2];
    if (sentenceSet.has(sentence)) {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${i + 1}: Duplicate sentence "${sentence}"`);
    }
    sentenceSet.add(sentence);

    if (side === "agree") {
      agree.push(sentence);
    } else {
      disagree.push(sentence);
    }
  }

  if (agree.length !== 3 || disagree.length !== 3) {
    throw new Error(`Unit ${unitNum}: Level 2 table: expected exactly 3 rows per side`);
  }

  return { question, agree, disagree };
}

function parseExercisesNote(content, unitNum, validWords, expectedRowCount, wordErrorMsg) {
  const lines = content.split(/\r?\n/);
  if (!lines[0].startsWith("# Unit ")) {
    throw new Error(`Unit ${unitNum}: Exercises: first line is not a unit heading`);
  }

  const level1Idx = lines.findIndex(l => l.startsWith("## Level 1"));
  if (level1Idx === -1) {
    throw new Error(`Unit ${unitNum}: Exercises: missing Level 1 section`);
  }

  const nextLevelIdx = lines.findIndex((l, i) => i > level1Idx && l.startsWith("## Level "));
  const notesIdx = lines.findIndex((l, i) => i > level1Idx && l.startsWith("## Notes"));
  const endIdx = [nextLevelIdx, notesIdx].filter(i => i !== -1).reduce((a, b) => Math.min(a, b), lines.length);

  let instruction = "";
  for (let i = level1Idx + 1; i < endIdx; i++) {
    const line = lines[i].trim();
    if (line && !line.startsWith("|")) {
      instruction = line;
      break;
    }
  }
  if (!instruction) {
    throw new Error(`Unit ${unitNum}: Exercises Level 1: instruction line not found`);
  }

  const { rows } = parseTable(lines, level1Idx, endIdx, "Level 1 table", unitNum, 3, (cell, colIdx) => {
    if (colIdx === 1) return cleanSentenceCell(cell);
    return cleanCell(cell);
  });

  if (rows.length !== expectedRowCount) {
    throw new Error(`Unit ${unitNum}: Level 1 table: expected ${expectedRowCount} rows but found ${rows.length}`);
  }

  for (let i = 0; i < rows.length; i++) {
    const num = Number(rows[i][0]);
    if (num !== i + 1) {
      throw new Error(`Unit ${unitNum}: Level 1 table, row ${i + 1}: expected # ${i + 1} but found ${num}`);
    }
  }

  const usedAnswers = new Set();
  for (let i = 0; i < rows.length; i++) {
    const sentence = rows[i][1];
    const answer = rows[i][2];

    const underscores = (sentence.match(/___/g) || []).length;
    if (underscores !== 1) {
      throw new Error(`Unit ${unitNum}: Level 1 table, row ${i + 1}: Sentence must have exactly one ___ but found ${underscores}`);
    }

    if (!validWords.includes(answer)) {
      throw new Error(`Unit ${unitNum}: Level 1 table, row ${i + 1}: Answer "${answer}" is not ${wordErrorMsg}`);
    }
    if (usedAnswers.has(answer)) {
      throw new Error(`Unit ${unitNum}: Level 1 table, row ${i + 1}: Answer "${answer}" is used more than once`);
    }
    usedAnswers.add(answer);
  }

  const result = {
    level: 1,
    instruction,
    items: rows.map((r, i) => ({
      number: i + 1,
      sentence: r[1],
      answer: r[2]
    }))
  };

  return result;
}

function findUnitFolders() {
  const entries = readdirSync(VAULT_DIR);
  const units = [];
  for (const entry of entries) {
    const full = join(VAULT_DIR, entry);
    if (!statSync(full).isDirectory()) continue;
    const m = entry.match(/^Unit (\d+)$/);
    if (m) units.push({ num: Number(m[1]), dir: full });
  }
  units.sort((a, b) => a.num - b.num);
  return units;
}

function writeJson(filePath, data) {
  writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function main() {
  const units = findUnitFolders();
  const vocabResults = [];
  const vocabExerciseResults = [];
  const readingResults = [];
  const readingExerciseResults = [];

  // First pass: parse all vocabulary and reading notes
  for (const { num, dir } of units) {
    const vocabPath = join(dir, `Unit ${num} - Vocabulary.md`);
    if (!existsSync(vocabPath)) {
      console.log(`Skipped Unit ${num}: no Vocabulary note`);
      continue;
    }
    const vocabContent = readUtf8(vocabPath);
    const { topic: vocabTopic, rows: vocabRows } = parseVocabularyNote(vocabContent, num);

    const vocabWords = vocabRows.map((r, i) => ({
      number: i + 1,
      word: r[1],
      type: r[2],
      meaning: r[3],
      example: r[4],
      isKey: i < 8
    }));

    const keyWords = vocabWords.filter(w => w.isKey).map(w => w.word);
    vocabResults.push({ unitData: { unit: num, topic: vocabTopic, words: vocabWords }, outFile: join(OUT_DIR, `unit-${num}-vocabulary.json`), keyWords });

    const readingPath = join(dir, `Unit ${num} - Reading.md`);
    if (existsSync(readingPath)) {
      const readingContent = readUtf8(readingPath);
      const { topic: readingTopic, rows: readingRows } = parseReadingNote(readingContent, num);

      const readingWords = readingRows.map((r, i) => ({
        number: i + 1,
        word: r[1],
        type: r[2],
        meaning: r[3],
        example: r[4],
        isKey: false
      }));

      const allReadingWords = readingWords.map(w => w.word);
      readingResults.push({ unitData: { unit: num, topic: readingTopic, words: readingWords }, outFile: join(OUT_DIR, `unit-${num}-reading.json`), allReadingWords });
    }
  }

  // Second pass: parse exercises notes
  for (const { num, dir } of units) {
    const vocabExercisesPath = join(dir, `Unit ${num} - Vocabulary Exercises.md`);
    if (existsSync(vocabExercisesPath)) {
      const vocab = vocabResults.find(v => v.unitData.unit === num);
      if (!vocab) throw new Error(`Unit ${num}: has an Exercises note but no Vocabulary note`);

      const level1 = parseExercisesNote(readUtf8(vocabExercisesPath), num, vocab.keyWords, 8, "one of the unit's 8 key words");
      const exercisesData = { unit: num, levels: [level1] };
      vocabExerciseResults.push({ exercisesData, outFile: join(OUT_DIR, `unit-${num}-vocabulary-exercises.json`) });
    }

    const readingExercisesPath = join(dir, `Unit ${num} - Reading Exercises.md`);
    if (existsSync(readingExercisesPath)) {
      const reading = readingResults.find(r => r.unitData.unit === num);
      if (!reading) throw new Error(`Unit ${num}: has a Reading Exercises note but no Reading note`);

      const content = readUtf8(readingExercisesPath);
      const level1 = parseExercisesNote(content, num, reading.allReadingWords, 20, "one of the unit's 20 words");
      const opinion = parseOpinion(content, num);
      const exercisesData = { unit: num, levels: [level1] };
      if (opinion !== undefined) {
        exercisesData.opinion = opinion;
      }
      readingExerciseResults.push({ exercisesData, outFile: join(OUT_DIR, `unit-${num}-reading-exercises.json`) });
    }
  }

  // All units parsed successfully, now write
  ensureDir(OUT_DIR);
  for (const { unitData, outFile } of vocabResults) {
    writeJson(outFile, unitData);
    console.log(`Wrote ${outFile.split(/[/\\]/).pop()} (${unitData.words.length} words)`);
  }
  for (const { exercisesData, outFile } of vocabExerciseResults) {
    writeJson(outFile, exercisesData);
    console.log(`Wrote ${outFile.split(/[/\\]/).pop()} (${exercisesData.levels[0].items.length} items)`);
  }
  for (const { unitData, outFile } of readingResults) {
    writeJson(outFile, unitData);
    console.log(`Wrote ${outFile.split(/[/\\]/).pop()} (${unitData.words.length} words)`);
  }
  for (const { exercisesData, outFile } of readingExerciseResults) {
    writeJson(outFile, exercisesData);
    console.log(`Wrote ${outFile.split(/[/\\]/).pop()} (${exercisesData.levels[0].items.length} items)`);
  }

  const indexData = {
    units: vocabResults.map(({ unitData }) => {
      const unitNum = unitData.unit;
      const skills = { vocabulary: `unit-${unitNum}-vocabulary.json` };
      const reading = readingResults.find(r => r.unitData.unit === unitNum);
      if (reading) {
        skills.reading = `unit-${unitNum}-reading.json`;
      }
      return {
        unit: unitNum,
        topic: unitData.topic,
        skills
      };
    })
  };
  const indexPath = join(OUT_DIR, "index.json");
  writeJson(indexPath, indexData);
  console.log(`Wrote index.json (${vocabResults.length} units)`);
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
}
