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

let processedQuizzes = [];

const testDir = join(vault, "Test");
if (existsSync(testDir)) {
  for (const file of readdirSync(testDir)) {
    const match = file.match(/^Quiz Reading (\d+)\.md$/);
    if (!match) continue;
    const n = Number(match[1]);
    const notePath = join(testDir, file);

    const txt = readFileSync(notePath, "utf8");

    // ---- Title ----
    const firstLine = txt.split(/\r?\n/)[0] || "";
    const titleMatch = firstLine.match(new RegExp(`^# Quiz Reading ${n} -\\s*(.+)$`));
    if (!titleMatch) {
      fail(`Quiz Reading ${n}: missing or invalid title line`);
    }
    const title = clean(titleMatch[1]);

    // ---- Source ----
    const sourceMatch = txt.match(/^Source:\s*(.+)$/m);
    if (!sourceMatch) {
      fail(`Quiz Reading ${n}: missing Source line`);
    }
    const source = clean(sourceMatch[1]);

    // ---- Passage ----
    const passageSec = getSection(txt, "Passage");
    if (!passageSec) {
      fail(`Quiz Reading ${n}: missing "## Passage"`);
    }

    const passageLines = passageSec.split(/\r?\n/);
    const passage = [];
    let expectedPassageNum = 1;

    for (const line of passageLines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const pMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
      if (!pMatch) {
        fail(`Quiz Reading ${n}: passage line does not start with expected number format`);
      }
      const pNum = Number(pMatch[1]);
      if (pNum !== expectedPassageNum) {
        fail(`Quiz Reading ${n}: passage numbers not sequential, expected ${expectedPassageNum}, got ${pNum}`);
      }
      passage.push(clean(pMatch[2]));
      expectedPassageNum++;
    }

    if (passage.length === 0) {
      fail(`Quiz Reading ${n}: passage has no paragraphs`);
    }

    // ---- Questions ----
    const questionsSec = getSection(txt, "Questions");
    if (!questionsSec) {
      fail(`Quiz Reading ${n}: missing "## Questions"`);
    }

    const groupRegex = /^### Questions (\d+)-(\d+)|### Question (\d+)\s*$/gm;
    let groupMatches = [];
    let gm;
    while ((gm = groupRegex.exec(questionsSec)) !== null) {
      let from, to;
      if (gm[1] !== undefined && gm[2] !== undefined) {
        from = Number(gm[1]);
        to = Number(gm[2]);
      } else if (gm[3] !== undefined) {
        from = Number(gm[3]);
        to = Number(gm[3]);
      }
      groupMatches.push({
        from,
        to,
        index: gm.index,
        matchStr: gm[0],
      });
    }

    if (groupMatches.length === 0) {
      fail(`Quiz Reading ${n}: no question groups found`);
    }

    let expectedGroupFrom = null;
    const groups = [];

    for (let i = 0; i < groupMatches.length; i++) {
      const curr = groupMatches[i];
      const from = curr.from;
      const to = curr.to;

      if (expectedGroupFrom === null) {
        if (from < 1) {
          fail(`Quiz Reading ${n}: first group from number must be >= 1, got ${from}`);
        }
      } else {
        if (from !== expectedGroupFrom) {
          fail(`Quiz Reading ${n}: group numbering gap, expected start ${expectedGroupFrom}, got ${from}`);
        }
      }
      if (from > to) {
        fail(`Quiz Reading ${n}: invalid group range ${from}-${to}`);
      }
      expectedGroupFrom = to + 1;

      const groupStartIdx = curr.index + curr.matchStr.length;
      const nextCurr = groupMatches[i + 1];
      const groupEndIdx = nextCurr ? nextCurr.index : questionsSec.length;
      const groupContent = questionsSec.slice(groupStartIdx, groupEndIdx);

      const groupLines = groupContent.split(/\r?\n/).filter((l) => l.trim() !== "");
      if (groupLines.length === 0) {
        fail(`Quiz Reading ${n}: empty group content for questions ${from}-${to}`);
      }

      const instruction = clean(groupLines[0]);

      // Determine kind and parse
      const hasLetterPersonTable = groupContent.includes("| Letter | Person |");
      const hasLetterOptionTable = groupContent.includes("| Letter | Option |");
      const isTfng = groupContent.includes("| # | Statement | Answer |") && !hasLetterPersonTable;
      const isSummary = groupContent.includes("Title:") && groupContent.includes("Summary text:") && groupContent.includes("| # | Answer |");
      const isPick = hasLetterOptionTable && groupContent.includes("Answers (the 3 letters, any order):");
      const isChoice = hasLetterOptionTable && groupContent.includes("Question:") && groupContent.includes("Answer:") && !groupContent.includes("Answers (the");
      const isMatching = hasLetterPersonTable && groupContent.includes("| # | Statement | Answer |");

      if (isTfng) {
        const rows = groupContent
          .split(/\r?\n/)
          .filter((l) => l.trim().startsWith("|"))
          .slice(2); // header & sep

        const items = [];
        for (let r = 0; r < rows.length; r++) {
          const cells = rows[r]
            .trim()
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim());
          if (cells.length !== 3) {
            fail(`Quiz Reading ${n}: TFNG row does not have 3 cells`);
          }
          if (cells.some((c) => c === "")) {
            fail(`Quiz Reading ${n}: empty cell in TFNG table`);
          }
          const num = Number(cells[0]);
          const statement = clean(cells[1]);
          const answer = clean(cells[2]);

          if (answer !== "TRUE" && answer !== "FALSE" && answer !== "NOT GIVEN") {
            fail(`Quiz Reading ${n}: invalid TFNG answer "${answer}"`);
          }
          items.push({ number: num, statement, answer });
        }

        if (items.length !== to - from + 1) {
          fail(`Quiz Reading ${n}: TFNG item count mismatch for group ${from}-${to}`);
        }
        for (let idx = 0; idx < items.length; idx++) {
          if (items[idx].number !== from + idx) {
            fail(`Quiz Reading ${n}: TFNG items not sequential starting at ${from}`);
          }
        }

        groups.push({
          kind: "tfng",
          from,
          to,
          instruction,
          items,
        });
      } else if (isSummary) {
        const titleLineMatch = groupContent.match(/^Title:\s*(.+)$/m);
        const textLineMatch = groupContent.match(/^Summary text:\s*(.+)$/m);
        if (!titleLineMatch || !textLineMatch) {
          fail(`Quiz Reading ${n}: summary missing Title or Summary text line`);
        }
        const summaryTitle = clean(titleLineMatch[1]);
        const summaryText = clean(textLineMatch[1]);

        for (let num = from; num <= to; num++) {
          const placeholder = `___ (${num})`;
          if (!summaryText.includes(placeholder)) {
            fail(`Quiz Reading ${n}: summary text missing placeholder for ${num}`);
          }
        }

        const rows = groupContent
          .split(/\r?\n/)
          .filter((l) => l.trim().startsWith("|"))
          .slice(2);

        const items = [];
        for (let r = 0; r < rows.length; r++) {
          const cells = rows[r]
            .trim()
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim());
          if (cells.length !== 2) {
            fail(`Quiz Reading ${n}: summary row does not have 2 cells`);
          }
          if (cells.some((c) => c === "")) {
            fail(`Quiz Reading ${n}: empty cell in summary table`);
          }
          const num = Number(cells[0]);
          const rawAnswers = cells[1];
          const answers = rawAnswers
            .split("/")
            .map((a) => clean(a))
            .filter((a) => a !== "");

          if (answers.length === 0) {
            fail(`Quiz Reading ${n}: summary item ${num} has no answers`);
          }
          items.push({ number: num, answers });
        }

        if (items.length !== to - from + 1) {
          fail(`Quiz Reading ${n}: summary item count mismatch for group ${from}-${to}`);
        }
        for (let idx = 0; idx < items.length; idx++) {
          if (items[idx].number !== from + idx) {
            fail(`Quiz Reading ${n}: summary items not sequential starting at ${from}`);
          }
        }

        groups.push({
          kind: "summary",
          from,
          to,
          instruction,
          title: summaryTitle,
          text: summaryText,
          items,
        });
      } else if (isPick) {
        const rows = groupContent
          .split(/\r?\n/)
          .filter((l) => l.trim().startsWith("|"))
          .slice(2);

        const options = [];
        for (let r = 0; r < rows.length; r++) {
          const cells = rows[r]
            .trim()
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim());
          if (cells.length !== 2) {
            fail(`Quiz Reading ${n}: pick row does not have 2 cells`);
          }
          if (cells.some((c) => c === "")) {
            fail(`Quiz Reading ${n}: empty cell in pick options table`);
          }
          const letter = clean(cells[0]);
          const text = clean(cells[1]);
          options.push({ letter, text });
        }

        if (options.length === 0) {
          fail(`Quiz Reading ${n}: pick group has no options`);
        }

        for (let idx = 0; idx < options.length; idx++) {
          const expectedLetter = String.fromCharCode(65 + idx);
          if (options[idx].letter !== expectedLetter) {
            fail(`Quiz Reading ${n}: pick options letters not sequential starting at A`);
          }
        }

        const ansLineMatch = groupContent.match(/^Answers\s*\([^)]+\):\s*(.+)$/m);
        if (!ansLineMatch) {
          fail(`Quiz Reading ${n}: pick group missing Answers line`);
        }

        const rawAnswers = ansLineMatch[1];
        const answers = rawAnswers
          .split(",")
          .map((a) => clean(a))
          .filter((a) => a !== "");

        const expectedCount = to - from + 1;
        if (answers.length !== expectedCount) {
          fail(`Quiz Reading ${n}: pick answers count (${answers.length}) does not match range size (${expectedCount})`);
        }

        const optionLetters = new Set(options.map((o) => o.letter));
        const seenAnswers = new Set();
        for (const ans of answers) {
          if (!optionLetters.has(ans)) {
            fail(`Quiz Reading ${n}: pick answer "${ans}" is not a valid option letter`);
          }
          if (seenAnswers.has(ans)) {
            fail(`Quiz Reading ${n}: duplicate pick answer "${ans}"`);
          }
          seenAnswers.add(ans);
        }

        groups.push({
          kind: "pick",
          from,
          to,
          instruction,
          options,
          answers,
        });
      } else if (isChoice) {
        if (from !== to) {
          fail(`Quiz Reading ${n}: choice group range must have from === to, got ${from}-${to}`);
        }

        const tableRows = groupContent
          .split(/\r?\n/)
          .filter((l) => l.trim().startsWith("|"))
          .slice(2);

        const options = [];
        for (let r = 0; r < tableRows.length; r++) {
          const cells = tableRows[r]
            .trim()
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim());
          if (cells.length !== 2) {
            fail(`Quiz Reading ${n}: choice row does not have 2 cells`);
          }
          if (cells.some((c) => c === "")) {
            fail(`Quiz Reading ${n}: empty cell in choice options table`);
          }
          const letter = clean(cells[0]);
          const text = clean(cells[1]);
          options.push({ letter, text });
        }

        if (options.length === 0) {
          fail(`Quiz Reading ${n}: choice group has no options`);
        }

        for (let idx = 0; idx < options.length; idx++) {
          const expectedLetter = String.fromCharCode(65 + idx);
          if (options[idx].letter !== expectedLetter) {
            fail(`Quiz Reading ${n}: choice options letters not sequential starting at A`);
          }
        }

        const qLineMatch = groupContent.match(/^Question:\s*(.+)$/m);
        const aLineMatch = groupContent.match(/^Answer:\s*(.+)$/m);
        if (!qLineMatch || !aLineMatch) {
          fail(`Quiz Reading ${n}: choice group missing Question or Answer line`);
        }

        const question = clean(qLineMatch[1]);
        const answer = clean(aLineMatch[1]);

        const optionLetters = new Set(options.map((o) => o.letter));
        if (!optionLetters.has(answer)) {
          fail(`Quiz Reading ${n}: choice answer "${answer}" is not a valid option letter`);
        }

        groups.push({
          kind: "choice",
          from,
          to,
          instruction,
          question,
          options,
          answer,
        });
      } else if (isMatching) {
        const parts = groupContent.split(/\|\s*#\s*\|\s*Statement\s*\|\s*Answer\s*\|/);
        if (parts.length < 2) {
          fail(`Quiz Reading ${n}: matching group missing statement table`);
        }
        const part1 = parts[0];
        const part2 = parts[1];

        const peopleRows = part1
          .split(/\r?\n/)
          .filter((l) => l.trim().startsWith("|"))
          .slice(2);

        const people = [];
        for (let r = 0; r < peopleRows.length; r++) {
          const cells = peopleRows[r]
            .trim()
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim());
          if (cells.length !== 2) {
            fail(`Quiz Reading ${n}: matching people row does not have 2 cells`);
          }
          if (cells.some((c) => c === "")) {
            fail(`Quiz Reading ${n}: empty cell in matching people table`);
          }
          const letter = clean(cells[0]);
          const text = clean(cells[1]);
          people.push({ letter, text });
        }

        if (people.length === 0) {
          fail(`Quiz Reading ${n}: matching group has no people`);
        }

        for (let idx = 0; idx < people.length; idx++) {
          const expectedLetter = String.fromCharCode(65 + idx);
          if (people[idx].letter !== expectedLetter) {
            fail(`Quiz Reading ${n}: matching people letters not sequential starting at A`);
          }
        }

        const itemRows = part2
          .split(/\r?\n/)
          .filter((l) => l.trim().startsWith("|"))
          .slice(1);

        const items = [];
        for (let r = 0; r < itemRows.length; r++) {
          const cells = itemRows[r]
            .trim()
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim());
          if (cells.length !== 3) {
            fail(`Quiz Reading ${n}: matching item row does not have 3 cells`);
          }
          if (cells.some((c) => c === "")) {
            fail(`Quiz Reading ${n}: empty cell in matching item table`);
          }
          const num = Number(cells[0]);
          const statement = clean(cells[1]);
          const answer = clean(cells[2]);
          items.push({ number: num, statement, answer });
        }

        if (items.length !== to - from + 1) {
          fail(`Quiz Reading ${n}: matching item count mismatch for group ${from}-${to}`);
        }
        for (let idx = 0; idx < items.length; idx++) {
          if (items[idx].number !== from + idx) {
            fail(`Quiz Reading ${n}: matching items not sequential starting at ${from}`);
          }
        }

        const peopleLetters = new Set(people.map((p) => p.letter));
        for (const item of items) {
          if (!peopleLetters.has(item.answer)) {
            fail(`Quiz Reading ${n}: matching answer "${item.answer}" is not a valid person letter`);
          }
        }

        groups.push({
          kind: "matching",
          from,
          to,
          instruction,
          people,
          items,
        });
      } else {
        fail(`Quiz Reading ${n}: unknown group kind for questions ${from}-${to}`);
      }
    }

    // ---- Explanations ----
    const explanationsSec = getSection(txt, "Explanations");
    if (!explanationsSec) {
      fail(`Quiz Reading ${n}: missing "## Explanations"`);
    }

    const expRegex = /^### (\d+)\s*$/gm;
    let expMatches = [];
    let em;
    while ((em = expRegex.exec(explanationsSec)) !== null) {
      expMatches.push({
        number: Number(em[1]),
        index: em.index,
        matchStr: em[0],
      });
    }

    const firstGroupFrom = groups[0].from;
    const lastGroupTo = groups[groups.length - 1].to;
    const expectedExpCount = lastGroupTo - firstGroupFrom + 1;

    if (expMatches.length !== expectedExpCount) {
      fail(`Quiz Reading ${n}: explanations count mismatch, expected ${expectedExpCount}, got ${expMatches.length}`);
    }

    const explanations = [];
    for (let i = 0; i < expMatches.length; i++) {
      const curr = expMatches[i];
      const expectedNum = firstGroupFrom + i;
      if (curr.number !== expectedNum) {
        fail(`Quiz Reading ${n}: explanation numbers not sequential starting at ${firstGroupFrom}, got ${curr.number}`);
      }

      const expStartIdx = curr.index + curr.matchStr.length;
      const nextCurr = expMatches[i + 1];
      const expEndIdx = nextCurr ? nextCurr.index : explanationsSec.length;
      const expContent = explanationsSec.slice(expStartIdx, expEndIdx);

      const whyMatch = expContent.match(/^- Why:\s*(.+)$/m);
      const whereMatch = expContent.match(/^- Where:\s*(.+)$/m);
      const tipMatch = expContent.match(/^- Tip:\s*(.+)$/m);

      if (!whyMatch || !whyMatch[1].trim()) {
        fail(`Quiz Reading ${n}: explanation ${expectedNum} missing or empty "- Why: " line`);
      }
      if (!whereMatch || !whereMatch[1].trim()) {
        fail(`Quiz Reading ${n}: explanation ${expectedNum} missing or empty "- Where: " line`);
      }
      if (!tipMatch || !tipMatch[1].trim()) {
        fail(`Quiz Reading ${n}: explanation ${expectedNum} missing or empty "- Tip: " line`);
      }

      explanations.push({
        number: expectedNum,
        why: clean(whyMatch[1]),
        where: clean(whereMatch[1]),
        tip: clean(tipMatch[1]),
      });
    }

    processedQuizzes.push({
      n,
      data: {
        id: n,
        title,
        source,
        passage,
        groups,
        explanations,
      },
    });
  }
}

if (!processedQuizzes.length) {
  process.exit(0);
}

mkdirSync(outDir, { recursive: true });

for (const { n, data } of processedQuizzes) {
  const outPath = join(outDir, `quiz-reading-${n}.json`);
  writeFileSync(outPath, JSON.stringify(data, null, 2), "utf8");
  console.log(`Wrote ${outPath}`);
}

process.exit(0);
