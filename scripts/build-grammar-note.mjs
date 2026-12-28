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

const clean = (str) => str.replace(/[`*]{2}|[`*]/g, "").trim();

function getSection(text, heading) {
  const regex = new RegExp(`^## ${heading}\\s*$`, "m");
  const match = regex.exec(text);
  if (!match) return null;
  const start = match.index + match[0].length;
  const rest = text.slice(start);
  const endMatch = /^##\s/m.exec(rest);
  return endMatch ? rest.slice(0, endMatch.index) : rest;
}

let processedUnits = [];

for (const folder of readdirSync(vault)) {
  const unitMatch = folder.match(/^Unit (\d+)$/);
  if (!unitMatch) continue;
  const unit = Number(unitMatch[1]);
  const notePath = join(vault, folder, `Unit ${unit} - Grammar.md`);
  if (!existsSync(notePath)) continue;

  const txt = readFileSync(notePath, "utf8");

  if (!txt.includes("## Structures")) continue; // silently skip

  // ---- Topic ----
  const topicLine = txt.match(/^Topic:\s*(.+)$/m);
  if (!topicLine) fail(`Unit ${unit}: missing Topic line`);
  const topic = clean(topicLine[1]);

  // ---- Structures ----
  const structuresSec = getSection(txt, "Structures");
  if (!structuresSec) fail(`Unit ${unit}: missing "## Structures"`);

  const structRows = structuresSec
    .split(/\r?\n/)
    .filter((l) => l.startsWith("|"))
    .slice(2) // skip header & separator
    .map((l) => {
      const cells = l
        .trim()
        .slice(1, -1) // remove leading and trailing |
        .split("|")
        .map((c) => c.trim());
      if (cells.length !== 5) {
        fail(`Unit ${unit}: structure row does not have 5 cells`);
      }
      if (cells.some((c) => c === "")) {
        fail(`Unit ${unit}: empty cell in structures table`);
      }
      return cells;
    });

  const structures = [];
  for (let i = 0; i < structRows.length; i++) {
    const [numStr, structure, form, meaning, example] = structRows[i];
    const num = Number(numStr);
    if (num !== i + 1) {
      fail(`Unit ${unit}: structures numbers not sequential at row ${i + 1}`);
    }
    structures.push({
      number: num,
      structure: clean(structure),
      form: clean(form),
      meaning: clean(meaning),
      example: clean(example),
    });
  }

  // ---- Usage ----
  const usageSec = getSection(txt, "Usage");
  if (!usageSec) fail(`Unit ${unit}: missing "## Usage"`);

  const usageLines = usageSec.split(/\r?\n/);
  const usage = [];
  let i = 0;
  while (i < usageLines.length) {
    const headingMatch = usageLines[i].match(/^### (\d+)\.\s*(.+)$/);
    if (!headingMatch) {
      i++;
      continue;
    }
    const num = Number(headingMatch[1]);
    const title = clean(headingMatch[2]);

    const lines = [];
    i++;
    while (i < usageLines.length && usageLines[i].startsWith("- ")) {
      lines.push(clean(usageLines[i].slice(2)));
      i++;
    }
    if (lines.length === 0) {
      fail(`Unit ${unit}: usage ${num} has no bullet lines`);
    }
    usage.push({ number: num, title, lines });
  }

  // validate usage numbering and count
  if (usage.length !== structures.length) {
    fail(`Unit ${unit}: usage count (${usage.length}) differs from structures count (${structures.length})`);
  }
  for (let idx = 0; idx < usage.length; idx++) {
    if (usage[idx].number !== idx + 1) {
      fail(`Unit ${unit}: usage numbers not sequential at entry ${idx + 1}`);
    }
  }

  // ---- Notes ----
  const notesSec = getSection(txt, "Notes");
  if (!notesSec) fail(`Unit ${unit}: missing "## Notes"`);

  const notes = notesSec
    .split(/\r?\n/)
    .filter((l) => l.startsWith("- "))
    .map((l) => clean(l.slice(2)));

  if (notes.length === 0) {
    fail(`Unit ${unit}: no notes found`);
  }

  processedUnits.push({
    unit,
    data: {
      unit,
      topic,
      structures,
      usage,
      notes,
    },
  });
}

// ── Write output only if at least one unit processed ───────────────────────
if (!processedUnits.length) process.exit(0);

mkdirSync(outDir, { recursive: true });

for (const { unit, data } of processedUnits) {
  const outPath = join(outDir, `unit-${unit}-grammar-note.json`);
  writeFileSync(outPath, JSON.stringify(data, null, 2), "utf8");
  console.log(`Wrote ${outPath}`);
}

process.exit(0);
