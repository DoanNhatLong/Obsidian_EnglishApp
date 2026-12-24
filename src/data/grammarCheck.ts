export type Provider = "groq" | "gemini";

export interface GrammarIssue {
  wrong: string;
  fix: string;
  reason: string;
}

/**
 * Sends the given text to the grammar‑check endpoint and returns the list of issues.
 *
 * @param text - The text to be analysed.
 * @param provider - The LLM provider to use.
 * @param signal - Optional AbortSignal to cancel the request.
 * @returns An array of GrammarIssue objects.
 * @throws Error when the response is not ok. The error message is taken from the
 *         `error` property of the JSON body, falling back to a generic message.
 */
export async function checkGrammar(
  text: string,
  provider: Provider,
  signal?: AbortSignal
): Promise<GrammarIssue[]> {
  const response = await fetch("/api/writing/grammar-check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text, provider }),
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

  const data = (await response.json()) as { issues: GrammarIssue[] };
  return data.issues ?? [];
}
