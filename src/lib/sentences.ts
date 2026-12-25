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
 * Appends a sentence to the given text.
 * If the original text (ignoring trailing whitespace) is empty, the sentence
 * is returned as‑is; otherwise it is concatenated with a single space.
 */
export function appendSentence(text: string, sentence: string): string {
  const base = text.trimEnd()
  if (!base) return sentence
  return `${base} ${sentence}`
}
