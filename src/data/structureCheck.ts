import type { Provider } from "./grammarCheck.ts";

export interface MeaningResult {
  step: number;
  ok: boolean;
  reason: string;
}

export async function fetchMeaningCheck(
  topic: string,
  sentences: string[],
  provider: Provider,
  signal?: AbortSignal
): Promise<MeaningResult[]> {
  const response = await fetch("/api/writing/structure-check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ topic, sentences, provider }),
    signal,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body && typeof body.error === "string") {
        message = body.error;
      }
    } catch {
      // ignore JSON parsing errors
    }
    throw new Error(message);
  }

  const data = (await response.json()) as { results?: MeaningResult[] };
  return data.results ?? [];
}
