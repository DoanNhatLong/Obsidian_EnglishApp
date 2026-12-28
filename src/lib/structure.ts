import { splitSentences } from "./sentences.ts"

export type StructureIssue =
  | "noEnd"
  | "personal"
  | "noOpinion"
  | "noReason"
  | "noExample"
  | "noConclusion"

export interface StructureRow {
  step: number
  sentence: string | null
  issues: StructureIssue[]
}

export interface StructureResult {
  rows: StructureRow[]
  written: number
  extra: number
}

/** Checks the structure of an essay according to the 8‑step template. */
export function checkStructure(text: string): StructureResult {
  const pieces = splitSentences(text)
  const rows: StructureRow[] = []

  for (let i = 1; i <= 8; i++) {
    const sentence = pieces[i - 1] ?? null
    const issues: StructureIssue[] = []

    if (sentence) {
      const trimmed = sentence.trim()

      // Rule common to all steps: sentence must end with punctuation.
      if (!/[.!?]$/.test(trimmed)) {
        issues.push("noEnd")
      }

      switch (i) {
        case 1: {
          // Personal language not allowed.
          if (/\b(i|my|me)\b/i.test(trimmed)) {
            issues.push("personal")
          }
          break
        }
        case 2: {
          // Opinion required.
          if (
            !/(?:\bagree\b|\bdisagree\b|in my opinion|in my view|i believe|i think|i feel)/i.test(
              trimmed,
            )
          ) {
            issues.push("noOpinion")
          }
          // Reason required.
          if (!/\b(because|since|due to|so that)\b/i.test(trimmed)) {
            issues.push("noReason")
          }
          break
        }
        case 5: {
          // Example required.
          if (!/(for example|for instance|such as)/i.test(trimmed)) {
            issues.push("noExample")
          }
          break
        }
        case 8: {
          // Conclusion must start with "in conclusion".
          if (!/^in conclusion\b/i.test(trimmed)) {
            issues.push("noConclusion")
          }
          break
        }
        // Steps 3,4,6,7 have no extra rules beyond the common “noEnd”.
      }
    }

    rows.push({ step: i, sentence, issues })
  }

  const written = pieces.length
  const extra = Math.max(0, written - 8)

  return { rows, written, extra }
}
