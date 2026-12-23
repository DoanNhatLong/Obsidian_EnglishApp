import {
  readFileSync,
  writeFileSync,
  readdirSync,
  existsSync,
  mkdirSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const vault = process.argv[2] ?? "D:/0 CS/English";
const outDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "data",
  "generated"
);
const fail = (msg) => {
  console.error(`Error: ${msg}`);
  process.exit(1);
};

function findSection(text, baseHeading) {
  const lines = text.split(/\r?\n/);
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^## (.+)/);
    if (m) {
      const h = m[1].trim();
      const cleanH = h.replace(/\s*\([^)]*\)/, "").trim();
      if (cleanH === baseHeading) {
        start = i;
        break;
      }
    }
  }
  if (start === -1) fail(`missing "## ${baseHeading}"`);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join("\n");
}

function parseWritingNote(filePath, unit) {
  const txt = readFileSync(filePath, "utf8");
  const lines = txt.split(/\r?\n/);

  if (!lines[0].startsWith("# Unit ")) {
    fail(`Unit ${unit}: writing note first line must start with "# Unit "`);
  }

  let topic = "";
  for (const line of lines) {
    if (line.startsWith("Topic: ")) {
      topic = line.substring("Topic: ".length).trim();
      break;
    }
  }
  if (!topic) fail(`Unit ${unit}: missing "Topic: ..."`);

  // --- Key words table ---
  const keySectionTxt = findSection(txt, "Key words");
  const keyLines = keySectionTxt.split(/\r?\n/).filter((l) => l.startsWith("|"));
  if (keyLines.length < 2) fail(`Unit ${unit}: Key words table missing header/separator`);
  const keyDataLines = keyLines.slice(2);
  if (keyDataLines.length !== 8) {
    fail(`Unit ${unit}: Key words table expected 8 rows, got ${keyDataLines.length}`);
  }

  const keyRows = [];
  const keyWords = [];
  for (const line of keyDataLines) {
    const parts = line.trim().slice(1, -1).split("|").map((c) => c.trim());
    if (parts.length !== 5) {
      fail(`Unit ${unit}: Key words row expected 5 columns`);
    }
    const [numStr, word, type, meaning, example] = parts;
    if (!numStr || !word || !type || !meaning || !example) {
      fail(`Unit ${unit}: Key words cell is empty`);
    }
    const num = Number(numStr);
    if (num < 1 || num > 8) {
      fail(`Unit ${unit}: Key words number should be 1-8, got ${num}`);
    }
    const cleanWord = word.replace(/[`*]/g, "");
    const cleanType = type.replace(/[`*]/g, "");
    const cleanMeaning = meaning.replace(/[`*]/g, "");
    const cleanExample = example.replace(/[`*]/g, "");
    keyRows.push({ num, word: cleanWord, type: cleanType, meaning: cleanMeaning, example: cleanExample });
    keyWords.push(cleanWord);
  }
  if (new Set(keyWords).size !== 8) {
    fail(`Unit ${unit}: duplicate words in Key words`);
  }

  // --- Other words table ---
  const otherSectionTxt = findSection(txt, "Other words");
  const otherLines = otherSectionTxt.split(/\r?\n/).filter((l) => l.startsWith("|"));
  if (otherLines.length < 2) fail(`Unit ${unit}: Other words table missing header/separator`);
  const otherDataLines = otherLines.slice(2);
  if (otherDataLines.length !== 12) {
    fail(`Unit ${unit}: Other words table expected 12 rows, got ${otherDataLines.length}`);
  }

  const otherRows = [];
  const otherWords = [];
  for (const line of otherDataLines) {
    const parts = line.trim().slice(1, -1).split("|").map((c) => c.trim());
    if (parts.length !== 5) {
      fail(`Unit ${unit}: Other words row expected 5 columns`);
    }
    const [numStr, word, type, meaning, example] = parts;
    if (!numStr || !word || !type || !meaning || !example) {
      fail(`Unit ${unit}: Other words cell is empty`);
    }
    const num = Number(numStr);
    if (num < 9 || num > 20) {
      fail(`Unit ${unit}: Other words number should be 9-20, got ${num}`);
    }
    const cleanWord = word.replace(/[`*]/g, "");
    const cleanType = type.replace(/[`*]/g, "");
    const cleanMeaning = meaning.replace(/[`*]/g, "");
    const cleanExample = example.replace(/[`*]/g, "");
    otherRows.push({ num, word: cleanWord, type: cleanType, meaning: cleanMeaning, example: cleanExample });
    otherWords.push(cleanWord);
  }
  if (new Set(otherWords).size !== 12) {
    fail(`Unit ${unit}: duplicate words in Other words`);
  }

  // --- Overall distinct words ---
  const allWords = keyWords.concat(otherWords);
  if (new Set(allWords).size !== 20) {
    fail(`Unit ${unit}: expected 20 distinct words, got ${new Set(allWords).size}`);
  }

  return {
    topic,
    keyRows,
    otherRows,
  };
}

function parseExercisesNote(filePath, unit, keyWordsList) {
  const txt = readFileSync(filePath, "utf8");
  const lines = txt.split(/\r?\n/);

  let level1Idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].match(/^## Level 1/)) {
      level1Idx = i;
      break;
    }
  }
  if (level1Idx === -1) fail(`Unit ${unit}: missing "## Level 1"`);

  // Instruction line: first non-empty line after "## Level 1" heading, skipping table rows
  let i = level1Idx + 1;
  while (i < lines.length && (!lines[i].trim() || lines[i].startsWith("|"))) {
    i++;
  }
  if (i >= lines.length) fail(`Unit ${unit}: missing instruction after "## Level 1"`);
  const rawInstr = lines[i]?.trim();
  if (!rawInstr) fail(`Unit ${unit}: missing instruction`);
  const instruction = rawInstr.replace(/[`*]/g, "");

  // Table rows after instruction
  const tableStart = i + 1;
  const tableLines = lines.slice(tableStart).filter((l) => l.startsWith("|"));
  if (tableLines.length < 2) fail(`Unit ${unit}: exercises table missing header/separator`);
  const dataLines = tableLines.slice(2);
  if (dataLines.length !== 8) {
    fail(`Unit ${unit}: exercises Level 1 expected 8 rows, got ${dataLines.length}`);
  }

  const items = [];
  const seenAnswers = new Set();
  for (const line of dataLines) {
    const parts = line.trim().slice(1, -1).split("|").map((c) => c.trim());
    if (parts.length !== 3) {
      fail(`Unit ${unit}: exercises row expected 3 columns`);
    }
    const [numStr, sentence, answer] = parts;
    const num = Number(numStr);
    if (num < 1 || num > 8) {
      fail(`Unit ${unit}: exercise number should be 1-8, got ${num}`);
    }

    const blanks = (sentence.match(/___/g) || []).length;
    if (blanks !== 1) {
      fail(`Unit ${unit}, row ${num}: sentence must contain exactly one ___`);
    }

    if (!keyWordsList.includes(answer)) {
      fail(`Unit ${unit}, row ${num}: answer "${answer}" not in key words`);
    }
    if (seenAnswers.has(answer)) {
      fail(`Unit ${unit}, row ${num}: answer "${answer}" used multiple times`);
    }
    seenAnswers.add(answer);

    const cleanSentence = sentence.replace(/[`*]/g, "");
    const cleanAnswer = answer.replace(/[`*]/g, "");

    items.push({
      number: num,
      sentence: cleanSentence,
      answer: cleanAnswer,
    });
  }

  return { instruction, items };
}

// --- Main ---
let unitsProcessed = 0;
const unitsData = [];

for (const folder of readdirSync(vault)) {
  const m = folder.match(/^Unit (\d+)$/);
  if (!m) continue;
  const unit = Number(m[1]);
  const writingPath = join(vault, folder, `Unit ${unit} - Writing.md`);
  const exercisesPath = join(vault, folder, `Unit ${unit} - Writing Exercises.md`);

  if (!existsSync(writingPath)) continue;

  unitsProcessed++;
  try {
    const writing = parseWritingNote(writingPath, unit);

    const writingWords = [...writing.keyRows, ...writing.otherRows].map((r, i) => ({
      number: r.num,
      word: r.word,
      type: r.type,
      meaning: r.meaning,
      example: r.example,
      isKey: i < 8,
    }));
    const writingData = {
      unit,
      topic: writing.topic,
      words: writingWords,
    };

    let exercisesData = null;
    if (existsSync(exercisesPath)) {
      const keyWordsList = writing.keyRows.map((r) => r.word);
      const ex = parseExercisesNote(exercisesPath, unit, keyWordsList);
      exercisesData = {
        unit,
        levels: [
          {
            level: 1,
            instruction: ex.instruction,
            items: ex.items.map((i) => ({
              number: i.number,
              sentence: i.sentence,
              answer: i.answer,
            })),
          },
        ],
      };
    }

    unitsData.push({ unit, writingData, exercisesData });
  } catch {
    process.exit(1);
  }
}

if (unitsProcessed === 0) {
  fail("no units found");
}

mkdirSync(outDir, { recursive: true });

for (const { unit, writingData, exercisesData } of unitsData) {
  const writingFile = join(outDir, `unit-${unit}-writing.json`);
  writeFileSync(writingFile, JSON.stringify(writingData, null, 2), "utf8");
  console.log(`Wrote ${writingFile}`);

  if (exercisesData) {
    const exercisesFile = join(outDir, `unit-${unit}-writing-exercises.json`);
    writeFileSync(exercisesFile, JSON.stringify(exercisesData, null, 2), "utf8");
    console.log(`Wrote ${exercisesFile}`);
  }
}

process.exit(0);
