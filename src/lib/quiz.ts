export interface QuizWord {
  word: string;
  meaning: string;
  example: string;
}

export type QuizKind = "meaning" | "typing" | "blank";

export interface QuizQuestion {
  id: string;
  kind: QuizKind;
  prompt: string;
  options: string[];
  answer: string;
}

export interface QuizResult {
  total: number;
  correct: number;
  byKind: Record<QuizKind, { correct: number; total: number }>;
  wrong: { question: QuizQuestion; given: string }[];
}

/** Normalize a string for answer comparison. */
export function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Fisher‑Yates shuffle, returns a new array. */
function shuffle<T>(array: T[], random: () => number): T[] {
  const arr = array.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Escape a string for use in a RegExp literal. */
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Build quiz questions from a word list. */
export function buildQuiz(
  words: QuizWord[],
  random: () => number = Math.random,
  variant?: 1 | 2 | 3,
): QuizQuestion[] {
  const per = Math.floor(words.length / 3);

  // Helper to pick distinct random items from an array (excluding a value).
  const pickDistinct = (
    source: string[],
    exclude: string,
    count: number,
  ): string[] => {
    const candidates = source.filter((v) => v !== exclude);
    const shuffled = shuffle(candidates, random);
    return shuffled.slice(0, count);
  };

  // Helper for blank options (case‑insensitive exclusion).
  const pickDistinctCaseInsensitive = (
    source: string[],
    exclude: string,
    count: number,
  ): string[] => {
    const excl = exclude.toLowerCase();
    const candidates = source.filter((v) => v.toLowerCase() !== excl);
    const shuffled = shuffle(candidates, random);
    return shuffled.slice(0, count);
  };

  // Gather all meanings and all words for option pools.
  const allMeanings = words.map((w) => w.meaning);
  const allWords = words.map((w) => w.word);

  let meaningWords: QuizWord[];
  let typingWords: QuizWord[];
  let blankWords: QuizWord[];

  if (variant !== undefined) {
    const totalToUse = per * 3;
    const kindMap: Record<number, QuizKind> = {
      0: "meaning",
      1: "typing",
      2: "blank",
    };

    const assignments: { word: QuizWord; kind: QuizKind }[] = [];
    for (let i = 0; i < totalToUse; i++) {
      const kIndex = (i + variant) % 3;
      assignments.push({
        word: words[i],
        kind: kindMap[kIndex],
      });
    }

    const canBlank = (w: QuizWord) =>
      w.example.toLowerCase().includes(w.word.toLowerCase());

    // Repair blank assignments
    for (let i = 0; i < assignments.length; i++) {
      if (assignments[i].kind === "blank" && !canBlank(assignments[i].word)) {
        // Find the first word that is not assigned "blank" AND can blank
        const swapIdx = assignments.findIndex(
          (a, idx) => idx !== i && a.kind !== "blank" && canBlank(a.word),
        );
        if (swapIdx !== -1) {
          const tempKind = assignments[i].kind;
          assignments[i].kind = assignments[swapIdx].kind;
          assignments[swapIdx].kind = tempKind;
        }
      }
    }

    meaningWords = assignments.filter((a) => a.kind === "meaning").map((a) => a.word);
    typingWords = assignments.filter((a) => a.kind === "typing").map((a) => a.word);
    blankWords = assignments.filter((a) => a.kind === "blank").map((a) => a.word);
  } else {
    // 1. Shuffle all words.
    const shuffledAll = shuffle(words, random);

    // Determine which words can be used for "blank".
    const canBlank = (w: QuizWord) =>
      w.example.toLowerCase().includes(w.word.toLowerCase());

    const blankCandidates = shuffledAll.filter(canBlank);
    blankWords = blankCandidates.slice(0, per);
    const blankCount = blankWords.length;

    // Remove blank words from the pool.
    const blankSet = new Set(blankWords);
    const remainingAfterBlank = shuffledAll.filter((w) => !blankSet.has(w));

    // 2. Shuffle the remaining words.
    const remainingShuffled = shuffle(remainingAfterBlank, random);

    meaningWords = remainingShuffled.slice(0, per);
    const typingBaseCount = per;
    const extraForTyping = per - blankCount;
    const typingCount = typingBaseCount + Math.max(0, extraForTyping);
    typingWords = remainingShuffled.slice(per, per + typingCount);
  }

  // Build meaning questions.
  const meaningQs: QuizQuestion[] = meaningWords.map((w) => {
    const otherMeanings = pickDistinct(allMeanings, w.meaning, 3);
    const options = shuffle([w.meaning, ...otherMeanings], random);
    return {
      id: "", // placeholder, will be set after group shuffle
      kind: "meaning",
      prompt: w.word,
      answer: w.meaning,
      options,
    };
  });

  // Build typing questions.
  const typingQs: QuizQuestion[] = typingWords.map((w) => ({
    id: "",
    kind: "typing",
    prompt: w.meaning,
    answer: w.word,
    options: [],
  }));

  // Build blank questions.
  const blankQs: QuizQuestion[] = blankWords.map((w) => {
    const escaped = escapeRegExp(w.word);
    const regex = new RegExp(escaped, "i");
    const prompt = w.example.replace(regex, "___");
    const otherWords = pickDistinctCaseInsensitive(allWords, w.word, 3);
    const options = shuffle([w.word, ...otherWords], random);
    return {
      id: "",
      kind: "blank",
      prompt,
      answer: w.word,
      options,
    };
  });

  // Shuffle each group individually.
  const shuffledMeaning = shuffle(meaningQs, random);
  const shuffledTyping = shuffle(typingQs, random);
  const shuffledBlank = shuffle(blankQs, random);

  // Assign IDs.
  shuffledMeaning.forEach((q, i) => {
    q.id = `meaning-${i + 1}`;
  });
  shuffledTyping.forEach((q, i) => {
    q.id = `typing-${i + 1}`;
  });
  shuffledBlank.forEach((q, i) => {
    q.id = `blank-${i + 1}`;
  });

  // Return in required order.
  return [...shuffledMeaning, ...shuffledTyping, ...shuffledBlank];
}

/** Grade a set of answers against the generated questions. */
export function gradeQuiz(
  questions: QuizQuestion[],
  answers: Record<string, string>,
): QuizResult {
  const byKind: Record<QuizKind, { correct: number; total: number }> = {
    meaning: { correct: 0, total: 0 },
    typing: { correct: 0, total: 0 },
    blank: { correct: 0, total: 0 },
  };

  const wrong: { question: QuizQuestion; given: string }[] = [];

  let totalCorrect = 0;

  for (const q of questions) {
    const givenRaw = answers.hasOwnProperty(q.id) ? answers[q.id] : "";
    const given = normalizeAnswer(givenRaw);
    const correctAns = normalizeAnswer(q.answer);
    const isCorrect = given === correctAns;

    byKind[q.kind].total += 1;
    if (isCorrect) {
      byKind[q.kind].correct += 1;
      totalCorrect += 1;
    } else {
      wrong.push({ question: q, given: givenRaw });
    }
  }

  return {
    total: questions.length,
    correct: totalCorrect,
    byKind,
    wrong,
  };
}
