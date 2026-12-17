import type { ExerciseItem } from "../data/exercises.ts"

export type Placements = (string | null)[]

export function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function placeWord(placements: Placements, index: number, word: string): Placements {
  if (index < 0 || index >= placements.length) return placements
  if (placements[index] !== null) return placements
  if (placements.includes(word)) return placements
  const result = [...placements]
  result[index] = word
  return result
}

export function removeWord(placements: Placements, index: number): Placements {
  if (index < 0 || index >= placements.length) return placements
  if (placements[index] === null) return placements
  const result = [...placements]
  result[index] = null
  return result
}

export function isComplete(placements: Placements): boolean {
  return placements.length > 0 && placements.every((p) => p !== null)
}

export function gradeAnswers(
  items: ExerciseItem[],
  placements: Placements
): { results: ("correct" | "wrong")[]; score: number } {
  const results: ("correct" | "wrong")[] = []
  let score = 0
  for (let i = 0; i < items.length; i++) {
    const placed = placements[i]
    const answer = items[i].answer
    const isCorrect =
      placed !== null &&
      placed.trim().toLowerCase() === answer.trim().toLowerCase()
    results.push(isCorrect ? "correct" : "wrong")
    if (isCorrect) score++
  }
  return { results, score }
}
