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

function topicsFrom(path, unit) {
  const txt = readFileSync(path, "utf8");
  const lines = section(txt, "Topics")
    .split(/\r?\n/)
    .filter((l) => l.startsWith("|"));
  if (lines.length < 3) fail(`Unit ${unit}: topics table missing rows`);
  const rows = lines.slice(2).map((l) =>
    l
      .trim()
      .slice(1, -1)
      .split("|")
      .map((c) => c.trim())
  );

  if (!rows.length) fail(`Unit ${unit}: at least one topic required`);

  const topics = [];
  const seenNum = new Set();
  const seenText = new Set();

  for (const [numStr, rawTopic] of rows) {
    const num = Number(numStr);
    if (!num || seenNum.has(num))
      fail(`Unit ${unit}: invalid or duplicate number "${numStr}"`);
    seenNum.add(num);

    const text = rawTopic.replace(/[`*]/g, "").trim();
    if (!text) fail(`Unit ${unit}, topic ${num}: empty text`);
    if (seenText.has(text))
      fail(`Unit ${unit}, topic ${num}: duplicate topic text`);
    seenText.add(text);

    topics.push({ number: num, text });
  }

  const max = Math.max(...topics.map((t) => t.number));
  if (max !== topics.length || seenNum.size !== topics.length)
    fail(`Unit ${unit}: numbers must run consecutively from 1 to ${topics.length}`);

  topics.sort((a, b) => a.number - b.number);
  return topics;
}

// ── Main processing ───────────────────────────────────────────────────────
let allUnits = [];

for (const folder of readdirSync(vault)) {
  const m = folder.match(/^Unit (\d+)$/);
  if (!m) continue;
  const unit = Number(m[1]);
  const notePath = join(vault, folder, `Unit ${unit} - Writing Topics.md`);
  if (!existsSync(notePath)) continue;

  const topics = topicsFrom(notePath, unit);
  allUnits.push({
    unit,
    file: join(outDir, `unit-${unit}-writing-topics.json`),
    data: { unit, topics },
  });
}

// ── Write output ───────────────────────────────────────────────────────────
if (!allUnits.length) fail("no units found");
mkdirSync(outDir, { recursive: true });

for (const { file, data } of allUnits) {
  writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
  console.log(`Wrote ${file} (${data.topics.length} topics)`);
}
process.exit(0);
