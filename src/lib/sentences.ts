export function countSentences(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0

  // Split on punctuation (., !, ?) that is followed by whitespace.
  const parts = trimmed.split(/(?<=[.!?])\s+/)

  let count = 0
  for (const part of parts) {
    const p = part.trim()
    if (/[.!?]$/.test(p)) count++
  }
  return count
}

/**
 * Splits a text into sentences.
 * Trims the input, returns an empty array when blank, otherwise splits it with
 * the same regex as countSentences (/(?<=[.!?])\s+/) and returns the trimmed
 * pieces that are not empty. A final piece without an end mark is included.
 */
export function splitSentences(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  const parts = trimmed.split(/(?<=[.!?])\s+/)
  const result: string[] = []

  for (const part of parts) {
    const p = part.trim()
    if (p) result.push(p)
  }

  return result
}

/**
 * Appends a sentence to the given text.
 * If the original text (ignoring trailing whitespace) is empty, the sentence
 * is returned as‑is; otherwise it is concatenated with a single space.
 */
export function appendSentence(text: string, sentence: string): string {
  const base = text.trimEnd()
  if (!base) return sentence
  return `${base} ${sentence}`
}
