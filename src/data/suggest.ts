import type { Provider } from "./grammarCheck.ts";

export async function fetchSuggestions(
  topic: string,
  text: string,
  provider: Provider,
  step: number,
  signal?: AbortSignal
): Promise<string[]> {
  const response = await fetch("/api/writing/suggest", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ topic, text, provider, step }),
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

  const data = (await response.json()) as { options?: string[] };
  return data.options ?? [];
}
