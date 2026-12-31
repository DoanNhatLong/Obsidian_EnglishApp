import type { ReadingQuiz } from "../lib/readingQuiz.ts";

const readingQuizMap = import.meta.glob(
  ["./generated/quiz-reading-*.json"],
  { eager: true, import: "default" }
) as Record<string, ReadingQuiz>;

export function getReadingQuiz(id: number): ReadingQuiz | undefined {
  const suffix = `/quiz-reading-${id}.json`;
  for (const [path, data] of Object.entries(readingQuizMap)) {
    if (path.endsWith(suffix)) return data;
  }
  return undefined;
}
