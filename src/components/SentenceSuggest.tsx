import { useState, useRef, useEffect } from "react";
import { TEXT } from "../data/siteText.ts";
import { fetchSuggestions } from "../data/suggest.ts";
import { countSentences } from "../lib/sentences.ts";
import type { Provider } from "../data/grammarCheck.ts";
import "./SentenceSuggest.css";

interface SentenceSuggestProps {
  topic: string;
  text: string;
  onBeforeSuggest: () => void;
  onPick: (sentence: string) => void;
}

export default function SentenceSuggest(props: SentenceSuggestProps) {
  const [loadingProvider, setLoadingProvider] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [suggestionData, setSuggestionData] = useState<{ step: number; options: string[] } | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const written = countSentences(props.text);
  const step = written + 1;

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleSuggest = async (provider: Provider) => {
    props.onBeforeSuggest();
    setError(null);
    setSuggestionData(null);
    setLoadingProvider(provider);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const currentStep = step;

    try {
      const options = await fetchSuggestions(props.topic, props.text, provider, currentStep, controller.signal);
      setSuggestionData({ step: currentStep, options });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (abortControllerRef.current === controller) {
        setLoadingProvider(null);
      }
    }
  };

  if (written >= 8) {
    return (
      <section className="suggest" aria-labelledby="suggest-title">
        <h2 id="suggest-title">{TEXT.suggestHeading}</h2>
        <p>{TEXT.suggestDone}</p>
      </section>
    );
  }

  return (
    <section className="suggest" aria-labelledby="suggest-title">
      <h2 id="suggest-title">{TEXT.suggestHeading}</h2>
      <p className="grammar-hint">{TEXT.suggestHint}</p>
      <p className="suggest-step">
        {TEXT.suggestNext}: {step} / 8 - {TEXT.suggestRoles[step - 1]}
      </p>

      <div className="grammar-actions">
        <button
          type="button"
          className="grammar-button grammar-button--primary"
          data-provider="groq"
          disabled={loadingProvider !== null}
          onClick={() => handleSuggest("groq")}
        >
          {loadingProvider === "groq" ? TEXT.suggestLoading : TEXT.suggestGroqButton}
        </button>
        <button
          type="button"
          className="grammar-button"
          data-provider="gemini"
          disabled={loadingProvider !== null}
          onClick={() => handleSuggest("gemini")}
        >
          {loadingProvider === "gemini" ? TEXT.suggestLoading : TEXT.suggestGeminiButton}
        </button>
      </div>

      {error && <p role="alert" className="grammar-error">{error}</p>}

      {suggestionData && suggestionData.step === step && suggestionData.options.length > 0 && (
        <ul className="suggest-options" aria-label={TEXT.suggestOptionsLabel}>
          {suggestionData.options.map((option, index) => (
            <li key={index}>
              <button
                type="button"
                className="suggest-option"
                onClick={() => props.onPick(option)}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
