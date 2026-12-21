export interface RoundQuestion {
  id: number
  number: number
  sentence: string
}

export interface Round {
  words: string[]
  questions: RoundQuestion[]
}

export async function fetchRound(
  unit: number,
  signal?: AbortSignal
): Promise<Round> {
  const response = await fetch(`/api/units/${unit}/vocabulary/level2/round`, { signal })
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
