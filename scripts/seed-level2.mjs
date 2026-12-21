import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_VAULT_DIR = "D:/0 CS/English";
const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..");
const DEFAULT_OUT_FILE = resolve(PROJECT_ROOT, "db/seed-level2.sql");

function ensureDir(dir) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function readUtf8(filePath) {
  return readFileSync(filePath, "utf8");
}

function splitRow(line) {
  const inner = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return inner.split("|").map(c => c.trim());
}

function isSeparatorRow(line) {
  const cells = splitRow(line);
  return cells.length >= 3 && cells.every(c => /^:?-{3,}:?$/.test(c));
}

function escapeSqlString(str) {
  return str.replace(/\\/g, "\\\\").replace(/'/g, "''");
}

function extractPlainWord(cell) {
  const m = cell.match(/^\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/);
  return m ? m[1] : cell;
}

function parseVocabulary(content, unitNum) {
  const lines = content.split(/\r?\n/);
  if (!lines[0].startsWith("# Unit ")) {
    throw new Error(`Unit ${unitNum}: first line is not a unit heading`);
  }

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

  const words = allRows.map(r => r[1]);
  if (new Set(words).size !== 20) {
    throw new Error(`Unit ${unitNum}: vocabulary must have exactly 20 distinct words`);
  }
  return words;
}

function parseTable(lines, headingIdx, endIdx, tableName, unitNum, expectedCells) {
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
    rows.push(cells);
  }
  return { rows, header: splitRow(lines[headerIdx]), headerIdx, sepIdx };
}

function findLevel2Section(lines) {
  const level2Idx = lines.findIndex(l => l.startsWith("## Level 2"));
  if (level2Idx === -1) return null;

  let endIdx = lines.length;
  for (let i = level2Idx + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      endIdx = i;
      break;
    }
  }
  return { start: level2Idx, end: endIdx };
}

function parseLevel2Exercises(content, unitNum, vocabWords) {
  const lines = content.split(/\r?\n/);
  const section = findLevel2Section(lines);
  if (!section) return null;

  const vocabSet = new Set(vocabWords);
  const wordSentences = new Map();
  for (const w of vocabWords) wordSentences.set(w, []);

  const { rows, header } = parseTable(lines, section.start, section.end, "Level 2 table", unitNum, 3);

  if (header.length !== 3 || header[0] !== "#" || header[1] !== "Word" || header[2] !== "Sentence") {
    throw new Error(`Unit ${unitNum}: Level 2 table header must be exactly "# | Word | Sentence"`);
  }

  const dataRows = rows;
  for (let i = 0; i < dataRows.length; i++) {
    const rowNum = i + 1;
    const [numStr, wordCell, sentence] = dataRows[i];

    const num = Number(numStr);
    if (!Number.isInteger(num) || num !== rowNum) {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${rowNum}: expected # ${rowNum} but found ${numStr}`);
    }

    const word = extractPlainWord(wordCell);

    if (!vocabSet.has(word)) {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${rowNum}: Word "${word}" is not in the unit's vocabulary`);
    }

    if (sentence.length === 0) {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${rowNum}: sentence is empty`);
    }
    if (sentence.length > 300) {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${rowNum}: sentence exceeds 300 characters`);
    }
    const underscores = (sentence.match(/___/g) || []).length;
    if (underscores !== 1) {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${rowNum}: sentence must contain exactly one "___" but found ${underscores}`);
    }

    const sentences = wordSentences.get(word);
    if (sentences.includes(sentence)) {
      throw new Error(`Unit ${unitNum}: Level 2 table, row ${rowNum}: duplicate sentence for word "${word}"`);
    }
    sentences.push(sentence);
  }

  for (const w of vocabWords) {
    const count = wordSentences.get(w).length;
    if (count !== 5) {
      throw new Error(`Unit ${unitNum}: word "${w}" has ${count} sentences, expected exactly 5`);
    }
  }

  return wordSentences;
}

function findUnitFolders(vaultDir) {
  const entries = readdirSync(vaultDir);
  const units = [];
  for (const entry of entries) {
    const full = join(vaultDir, entry);
    if (!statSync(full).isDirectory()) continue;
    const m = entry.match(/^Unit (\d+)$/);
    if (m) {
      const num = Number(m[1]);
      if (num >= 1 && num <= 255) units.push({ num, dir: full });
    }
  }
  units.sort((a, b) => a.num - b.num);
  return units;
}

function main() {
  const args = process.argv.slice(2);
  const vaultDir = args[0] || DEFAULT_VAULT_DIR;
  const outFile = args[1] ? resolve(PROJECT_ROOT, args[1]) : DEFAULT_OUT_FILE;

  if (!existsSync(vaultDir)) {
    console.error(`Error: vault directory not found: ${vaultDir}`);
    process.exitCode = 1;
    return;
  }

  const units = findUnitFolders(vaultDir);
  if (units.length === 0) {
    console.error("Error: no unit folders found");
    process.exitCode = 1;
    return;
  }

  const errors = [];
  const unitData = [];

  for (const { num, dir } of units) {
    const vocabPath = join(dir, `Unit ${num} - Vocabulary.md`);
    const exercisesPath = join(dir, `Unit ${num} - Vocabulary Exercises.md`);

    let vocabWords = [];
    if (existsSync(vocabPath)) {
      try {
        vocabWords = parseVocabulary(readUtf8(vocabPath), num);
      } catch (e) {
        errors.push(`Unit ${num}: ${e.message}`);
        continue;
      }
    }

    let level2Sentences = null;
    if (existsSync(exercisesPath)) {
      try {
        level2Sentences = parseLevel2Exercises(readUtf8(exercisesPath), num, vocabWords);
      } catch (e) {
        errors.push(`Unit ${num}: ${e.message}`);
        continue;
      }
    }

    if (level2Sentences) {
      if (vocabWords.length === 0) {
        errors.push(`Unit ${num}: has Level 2 section but no Vocabulary note`);
        continue;
      }
      if (vocabWords.length !== 20) {
        errors.push(`Unit ${num}: Vocabulary note must have exactly 20 words`);
        continue;
      }
      unitData.push({ num, words: vocabWords, sentences: level2Sentences });
    }
  }

  if (errors.length > 0) {
    for (const err of errors) console.error(`Error: ${err}`);
    process.exitCode = 1;
    return;
  }

  if (unitData.length === 0) {
    console.error("Error: no units have a Level 2 section");
    process.exitCode = 1;
    return;
  }

  let sql = "-- Generated by scripts/seed-level2.mjs - DO NOT EDIT\n";
  sql += "USE english_app;\n\n";

  let totalWords = 0;
  let totalSentences = 0;

  for (const { num, words, sentences } of unitData) {
    sql += "START TRANSACTION;\n";

    // 1) INSERT IGNORE INTO Words
    const wordValues = words.map(w => `(${num}, '${escapeSqlString(w)}')`).join(", ");
    sql += `INSERT IGNORE INTO Words (Unit, Word) VALUES ${wordValues};\n`;

    // 2) DELETE sentences for this unit
    sql += `DELETE s FROM Level2Sentences s JOIN Words w ON w.Id = s.WordId WHERE w.Unit = ${num};\n`;

    // 3) INSERT sentences
    for (const [word, sents] of sentences) {
      for (const sent of sents) {
        sql += `INSERT INTO Level2Sentences (WordId, Sentence) SELECT Id, '${escapeSqlString(sent)}' FROM Words WHERE Unit = ${num} AND Word = '${escapeSqlString(word)}';\n`;
        totalSentences++;
      }
    }

    sql += "COMMIT;\n\n";
    totalWords += words.length;
  }

  ensureDir(dirname(outFile));
  writeFileSync(outFile, sql, "utf8");

  console.log(`Wrote ${outFile}: ${unitData.length} unit(s), ${totalWords} words, ${totalSentences} sentences`);
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
}
