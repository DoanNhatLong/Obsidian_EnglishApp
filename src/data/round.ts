export interface RoundQuestion {
  id: number
  number: number
  sentence: string
  options?: string[]
}

export interface Round {
  words: string[]
  questions: RoundQuestion[]
}

export async function fetchRound(
  unit: number,
  signal?: AbortSignal,
  skill: "vocabulary" | "grammar" = "vocabulary"
): Promise<Round> {
  const response = await fetch(
    `/api/units/${unit}/${skill}/level2/round`,
    { signal }
  )
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const body = await response.json()
      if (body && typeof body.error === "string") {
        message = body.error
      }
    } catch {
      // ignore JSON parsing errors
    }
    throw new Error(message)
  }
  return (await response.json()) as Round
}

// New types and function for checking answers
export interface CheckResult {
  score: number
  total: number
  results: { id: number; correct: boolean; answer: string }[]
}

export async function checkAnswers(
  unit: number,
  skill: "vocabulary" | "grammar",
  answers: { id: number; word: string }[]
): Promise<CheckResult> {
  const response = await fetch(
    `/api/units/${unit}/${skill}/level2/check`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ answers })
    }
  )

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const body = await response.json()
      if (body && typeof body.error === "string") {
        message = body.error
      }
    } catch {
      // ignore JSON parsing errors
    }
    throw new Error(message)
  }

  return (await response.json()) as CheckResult
}
