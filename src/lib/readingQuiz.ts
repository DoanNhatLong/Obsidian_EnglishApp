export interface TfngGroup {
  kind: "tfng";
  from: number;
  to: number;
  instruction: string;
  items: {
    number: number;
    statement: string;
    answer: string;
  }[];
}

export interface SummaryGroup {
  kind: "summary";
  from: number;
  to: number;
  instruction: string;
  title: string;
  text: string;
  items: {
    number: number;
    answers: string[];
  }[];
}

export interface PickGroup {
  kind: "pick";
  from: number;
  to: number;
  instruction: string;
  options: {
    letter: string;
    text: string;
  }[];
  answers: string[];
}

export interface MatchingGroup {
  kind: "matching";
  from: number;
  to: number;
  instruction: string;
  people: {
    letter: string;
    text: string;
  }[];
  items: {
    number: number;
    statement: string;
    answer: string;
  }[];
}

export interface ChoiceGroup {
  kind: "choice";
  from: number;
  to: number;
  instruction: string;
  question: string;
  options: {
    letter: string;
    text: string;
  }[];
  answer: string;
}

export type ReadingGroup = TfngGroup | SummaryGroup | PickGroup | MatchingGroup | ChoiceGroup;

export interface ReadingExplanation { number: number; why: string; where: string; tip: string }

export interface ReadingQuiz {
  id: number;
  title: string;
  source: string;
  passage: string[];
  groups: ReadingGroup[];
  explanations: ReadingExplanation[];
}

export type ReadingAnswers = Record<string, string | string[]>;

export interface ReadingMark {
  number: number;
  correct: boolean;
  given: string;
  expected: string;
}

export interface ReadingResult {
  total: number;
  correct: number;
  marks: ReadingMark[];
}

/** Normalize text for reading quiz answer comparison. */
export function normalizeText(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Grade reading quiz answers against the quiz groups. */
export function gradeReading(
  quiz: ReadingQuiz,
  answers: ReadingAnswers,
): ReadingResult {
  let minNumber = Infinity;
  let maxNumber = 0;
  for (const group of quiz.groups) {
    if (group.from < minNumber) {
      minNumber = group.from;
    }
    if (group.to > maxNumber) {
      maxNumber = group.to;
    }
  }

  if (minNumber === Infinity) {
    minNumber = 1;
  }

  const marksMap = new Map<number, ReadingMark>();

  for (const group of quiz.groups) {
    if (group.kind === "tfng") {
      for (const item of group.items) {
        const rawGiven = answers[String(item.number)];
        const givenStr = typeof rawGiven === "string" ? rawGiven : "";
        const given = normalizeText(givenStr);
        const expected = normalizeText(item.answer);
        const correct = given !== "" && given === expected;

        marksMap.set(item.number, {
          number: item.number,
          correct,
          given: givenStr,
          expected: item.answer,
        });
      }
    } else if (group.kind === "summary") {
      for (const item of group.items) {
        const rawGiven = answers[String(item.number)];
        const givenStr = typeof rawGiven === "string" ? rawGiven : "";
        const given = normalizeText(givenStr);

        const expectedPrimary = item.answers[0] || "";
        let correct = false;

        if (given !== "") {
          for (const ans of item.answers) {
            if (given === normalizeText(ans)) {
              correct = true;
              break;
            }
          }
        }

        marksMap.set(item.number, {
          number: item.number,
          correct,
          given: givenStr,
          expected: expectedPrimary,
        });
      }
    } else if (group.kind === "pick") {
      const pickKey = `pick-${group.from}`;
      const rawGiven = answers[pickKey];
      const chosenLetters = Array.isArray(rawGiven)
        ? rawGiven
        : typeof rawGiven === "string" && rawGiven !== ""
        ? [rawGiven]
        : [];

      // Limit and order chosen letters to at most group.answers.length
      const effectiveChosen = chosenLetters.slice(0, group.answers.length);

      // Count how many of the effective chosen letters are in group.answers
      let c = 0;
      for (const letter of effectiveChosen) {
        if (group.answers.includes(letter)) {
          c++;
        }
      }

      const givenText = chosenLetters.join(", ");
      const expectedText = group.answers.join(", ");

      const groupSize = group.to - group.from + 1;
      for (let i = 0; i < groupSize; i++) {
        const qNum = group.from + i;
        const correct = i < c;
        marksMap.set(qNum, {
          number: qNum,
          correct,
          given: givenText,
          expected: expectedText,
        });
      }
    } else if (group.kind === "matching") {
      for (const item of group.items) {
        const rawGiven = answers[String(item.number)];
        const givenStr = typeof rawGiven === "string" ? rawGiven : "";
        const given = normalizeText(givenStr);
        const expected = normalizeText(item.answer);
        const correct = given !== "" && given === expected;

        marksMap.set(item.number, {
          number: item.number,
          correct,
          given: givenStr,
          expected: item.answer,
        });
      }
    } else if (group.kind === "choice") {
      const rawGiven = answers[String(group.from)];
      const givenStr = typeof rawGiven === "string" ? rawGiven : "";
      const given = normalizeText(givenStr);
      const expected = normalizeText(group.answer);
      const correct = given !== "" && given === expected;

      marksMap.set(group.from, {
        number: group.from,
        correct,
        given: givenStr,
        expected: group.answer,
      });
    }
  }

  const marks: ReadingMark[] = [];
  let correctCount = 0;

  for (let i = minNumber; i <= maxNumber; i++) {
    const mark = marksMap.get(i);
    if (mark) {
      marks.push(mark);
      if (mark.correct) {
        correctCount++;
      }
    } else {
      // Fallback for any unassigned question number
      marks.push({
        number: i,
        correct: false,
        given: "",
        expected: "",
      });
    }
  }

  const totalMarks = maxNumber >= minNumber ? maxNumber - minNumber + 1 : 0;

  return {
    total: totalMarks,
    correct: correctCount,
    marks,
  };
}
