// scripts/build-grammar.mjs – generate JSON exercises from vault notes.
// Usage: node scripts/build-grammar.mjs [vaultDir]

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

function section(text, heading) {
  const sec = text
    .split(/^## /m)
    .find((s) => s.split(/\r?\n/)[0].trim() === heading);
  if (!sec) fail(`missing "## ${heading}"`);
  return sec;
}

// ── Words table ─────────────────────────────────────────────────────────────
function wordsFrom(notePath) {
  const txt = readFileSync(notePath, "utf8");

  // Determine which section to use: Words (preferred) or Structures
  let sec;
  let isStructures = false;
  if (txt.match(/^## Words$/m)) {
    sec = section(txt, "Words");
    isStructures = false;
  } else if (txt.match(/^## Structures$/m)) {
    sec = section(txt, "Structures");
    isStructures = true;
  } else {
    fail(`missing "## Words" or "## Structures"`);
  }

  const tbl = sec
    .split(/\r?\n/)
    .filter((l) => l.startsWith("|"))
    .slice(2)
    .map((l) =>
      l
        .trim()
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim())
    );

  const words = tbl.map((r) => r[1]); // column “Word” (or structure name)
  if (new Set(words).size !== words.length)
    fail(`${notePath}: duplicate words`);
  return { words, isStructures };
}

// ── Level 1 section ────────────────────────────────────────────────────────
function level1From(exPath) {
  const txt = readFileSync(exPath, "utf8");
  const sec = section(txt, "Level 1");
  const lines = sec.split(/\r?\n/);
  // first non‑empty line that is not a table row = instruction
  let i = 1; // line 0 is the heading itself
  while (i < lines.length && (!lines[i].trim() || lines[i].startsWith("|")))
    i++;
  const rawInstr = lines[i]?.trim();
  if (!rawInstr) fail(`${exPath}: missing instruction`);
  const instruction = rawInstr.replace(/[`*]/g, "");

  // table rows start after the header+separator (first two "|" lines)
  const rows = lines
    .slice(i + 1)
    .filter((l) => l.startsWith("|"))
    .slice(2)
    .map((l) =>
      l
        .trim()
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim())
    );
  // rows → [number, sentence, answer]
  return { instruction, rows };
}

// ── Main processing ───────────────────────────────────────────────────────
let allUnits = [];

for (const folder of readdirSync(vault)) {
  const m = folder.match(/^Unit (\d+)$/);
  if (!m) continue;
  const unit = Number(m[1]);
  const note = join(vault, folder, `Unit ${unit} - Grammar.md`);
  const ex = join(vault, folder, `Unit ${unit} - Grammar Exercises.md`);
  if (!existsSync(ex)) continue;
  if (!existsSync(note)) fail(`Unit ${unit}: missing Grammar note`);

  const { words, isStructures } = wordsFrom(note);
  const { instruction, rows } = level1From(ex);

  if (rows.length !== words.length)
    fail(`Unit ${unit}: ${rows.length} rows, but ${words.length} words`);
  const seenNum = new Set();
  const seenAns = new Set();
  for (const [numStr, rawSent, ans] of rows) {
    const num = Number(numStr);
    if (!num || seenNum.has(num) || num < 1 || num > rows.length)
      fail(`Unit ${unit}, row ${numStr}: invalid or duplicate number`);
    seenNum.add(num);

    const sentence = rawSent.replace(/[`*]/g, "");
    const blanks = (sentence.match(/___/g) || []).length;
    if (blanks !== 1)
      fail(`Unit ${unit}, row ${num}: sentence must contain exactly one ___`);

    // For structure exercises we don't enforce answer being in the word list
    if (!isStructures && !words.includes(ans))
      fail(`Unit ${unit}, row ${num}: answer "${ans}" not in word list`);

    if (seenAns.has(ans))
      fail(`Unit ${unit}, row ${num}: answer "${ans}" used multiple times`);
    seenAns.add(ans);
  }

  const items = rows.map(([n, s, a]) => ({
    number: Number(n),
    sentence: s.replace(/[`*]/g, ""),
    answer: a,
  }));
  allUnits.push({
    unit,
    file: join(outDir, `unit-${unit}-grammar-exercises.json`),
    data: {
      unit,
      levels: [
        {
          level: 1,
          instruction,
          items,
        },
      ],
    },
  });
}

// ── Write output only if everything validated ─────────────────────────────
if (!allUnits.length) fail("no units found");
mkdirSync(outDir, { recursive: true });

for (const { file, data } of allUnits) {
  writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
  console.log(`Wrote ${file} (${data.levels[0].items.length} items)`);
}
process.exit(0);
