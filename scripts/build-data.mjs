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

function parseExercisesNote(content, unitNum, keyWords) {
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

  if (rows.length !== 8) {
    throw new Error(`Unit ${unitNum}: Level 1 table: expected 8 rows but found ${rows.length}`);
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

    if (!keyWords.includes(answer)) {
      throw new Error(`Unit ${unitNum}: Level 1 table, row ${i + 1}: Answer "${answer}" is not one of the unit's 8 key words`);
    }
    if (usedAnswers.has(answer)) {
      throw new Error(`Unit ${unitNum}: Level 1 table, row ${i + 1}: Answer "${answer}" is used more than once`);
    }
    usedAnswers.add(answer);
  }

  return {
    level: 1,
    instruction,
    items: rows.map((r, i) => ({
      number: i + 1,
      sentence: r[1],
      answer: r[2]
    }))
  };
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
  const exerciseResults = [];

  // First pass: parse all vocabulary notes
  for (const { num, dir } of units) {
    const vocabPath = join(dir, `Unit ${num} - Vocabulary.md`);
    if (!existsSync(vocabPath)) {
      console.log(`Skipped Unit ${num}: no Vocabulary note`);
      continue;
    }
    const content = readUtf8(vocabPath);
    const { topic, rows } = parseVocabularyNote(content, num);

    const words = rows.map((r, i) => ({
      number: i + 1,
      word: r[1],
      type: r[2],
      meaning: r[3],
      example: r[4],
      isKey: i < 8
    }));

    const keyWords = words.filter(w => w.isKey).map(w => w.word);
    vocabResults.push({ unitData: { unit: num, topic, words }, outFile: join(OUT_DIR, `unit-${num}-vocabulary.json`), keyWords });
  }

  // Second pass: parse exercises notes using key words from vocabulary
  for (const { num, dir } of units) {
    const exercisesPath = join(dir, `Unit ${num} - Vocabulary Exercises.md`);
    if (!existsSync(exercisesPath)) continue;

    const vocab = vocabResults.find(v => v.unitData.unit === num);
    if (!vocab) throw new Error(`Unit ${num}: has an Exercises note but no Vocabulary note`);

    const level1 = parseExercisesNote(readUtf8(exercisesPath), num, vocab.keyWords);

    const exercisesData = { unit: num, levels: [level1] };
    exerciseResults.push({ exercisesData, outFile: join(OUT_DIR, `unit-${num}-vocabulary-exercises.json`) });
  }

  // All units parsed successfully, now write
  ensureDir(OUT_DIR);
  for (const { unitData, outFile } of vocabResults) {
    writeJson(outFile, unitData);
    console.log(`Wrote ${outFile.split(/[/\\]/).pop()} (${unitData.words.length} words)`);
  }
  for (const { exercisesData, outFile } of exerciseResults) {
    writeJson(outFile, exercisesData);
    console.log(`Wrote ${outFile.split(/[/\\]/).pop()} (${exercisesData.levels[0].items.length} items)`);
  }

  const indexData = {
    units: vocabResults.map(({ unitData }) => ({
      unit: unitData.unit,
      topic: unitData.topic,
      skills: { vocabulary: `unit-${unitData.unit}-vocabulary.json` }
    }))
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
