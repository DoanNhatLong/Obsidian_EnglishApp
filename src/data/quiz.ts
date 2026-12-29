import type { QuizWord } from "../lib/quiz.ts";

interface VocabularyFile {
  words: {
    word: string;
    meaning: string;
    example: string;
  }[];
}

/** Load all generated vocabulary/reading/writing JSON files eagerly. */
const quizDataMap = import.meta.glob(
  [
    "./generated/unit-*-vocabulary.json",
    "./generated/unit-*-reading.json",
    "./generated/unit-*-writing.json",
  ],
  { eager: true, import: "default" }
) as Record<string, VocabularyFile>;

export function getQuizWords(unit: number): QuizWord[] {
  const suffixes = [
    `/unit-${unit}-vocabulary.json`,
    `/unit-${unit}-reading.json`,
    `/unit-${unit}-writing.json`,
  ];

  const seen = new Set<string>();
  const result: QuizWord[] = [];

  for (const suffix of suffixes) {
    for (const [path, data] of Object.entries(quizDataMap)) {
      if (path.endsWith(suffix)) {
        for (const w of data.words) {
          const lowered = w.word.toLowerCase();
          if (!seen.has(lowered)) {
            seen.add(lowered);
            result.push({ word: w.word, meaning: w.meaning, example: w.example });
          }
        }
        // Once the matching file is processed, move to the next suffix.
        break;
      }
    }
  }

  return result;
}
