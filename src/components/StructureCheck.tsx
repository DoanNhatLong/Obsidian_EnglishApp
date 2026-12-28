import { useState, useRef, useEffect } from "react";
import { TEXT } from "../data/siteText.ts";
import { checkStructure } from "../lib/structure.ts";
import { splitSentences } from "../lib/sentences.ts";
import { fetchMeaningCheck, type MeaningResult } from "../data/structureCheck.ts";
import type { Provider } from "../data/grammarCheck.ts";
import "./StructureCheck.css";

interface StructureCheckProps {
  topic: string;
  text: string;
}

export default function StructureCheck(props: StructureCheckProps) {
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [meaning, setMeaning] = useState<MeaningResult[] | null>(null);
  const [meaningProvider, setMeaningProvider] = useState<Provider | null>(null);
  const [loadingProvider, setLoadingProvider] = useState<Provider | null>(null);
  const [emptyError, setEmptyError] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleCheckStructure = () => {
    if (!props.text.trim()) {
      setEmptyError(true);
      return;
    }
    setEmptyError(false);
    setError(null);
    setSnapshot(props.text);
    setMeaning(null);
    setMeaningProvider(null);
  };

  const handleAiCheck = async (provider: Provider) => {
    if (!props.text.trim()) {
      setEmptyError(true);
      return;
    }
    setEmptyError(false);
    setError(null);
    setSnapshot(props.text);
    setMeaning(null);
    setMeaningProvider(null);
    setLoadingProvider(provider);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const sentences = splitSentences(props.text);
      const results = await fetchMeaningCheck(props.topic, sentences, provider, controller.signal);
      setMeaning(results);
      setMeaningProvider(provider);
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

  const result = snapshot !== null ? checkStructure(snapshot) : null;
  const extraSentences = snapshot !== null ? splitSentences(snapshot).slice(8) : [];

  return (
    <section className="structure-check" aria-labelledby="structure-title">
      <h2 id="structure-title">{TEXT.structureHeading}</h2>
      <p className="grammar-hint">{TEXT.structureHint}</p>

      <div className="grammar-actions">
        <button
          type="button"
          className="grammar-button grammar-button--primary"
          onClick={handleCheckStructure}
        >
          {TEXT.structureCodeButton}
        </button>
        <button
          type="button"
          className="grammar-button"
          data-provider="groq"
          disabled={loadingProvider !== null}
          onClick={() => handleAiCheck("groq")}
        >
          {loadingProvider === "groq" ? TEXT.structureChecking : TEXT.structureGroqButton}
        </button>
        <button
          type="button"
          className="grammar-button"
          data-provider="gemini"
          disabled={loadingProvider !== null}
          onClick={() => handleAiCheck("gemini")}
        >
          {loadingProvider === "gemini" ? TEXT.structureChecking : TEXT.structureGeminiButton}
        </button>
      </div>

      {emptyError && (
        <p role="alert" className="grammar-error">
          {TEXT.structureEmpty}
        </p>
      )}

      {error && (
        <p role="alert" className="grammar-error">
          {error}
        </p>
      )}

      {result !== null && (
        <>
          <p>
            {TEXT.structureWritten}: {result.written} / 8
          </p>

          {result.extra > 0 && (
            <>
              <p role="alert" className="grammar-error">
                {TEXT.structureTooMany}
              </p>
              <ul>
                {extraSentences.map((sent, index) => (
                  <li key={index}>{sent}</li>
                ))}
              </ul>
            </>
          )}

          <div className="structure-scroll">
            <table className="structure-table">
              <thead>
                <tr>
                  <th>{TEXT.colNumber}</th>
                  <th>{TEXT.structureColRole}</th>
                  <th>{TEXT.structureColRules}</th>
                  {meaning !== null && <th>{TEXT.structureColMeaning}</th>}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => {
                  const roleLabel = TEXT.suggestRoles[row.step - 1];
                  const meaningItem = meaning !== null ? meaning.find((m) => m.step === row.step) : null;

                  return (
                    <tr key={row.step}>
                      <td>{row.step}</td>
                      <td>
                        {roleLabel}
                        {row.sentence && (
                          <span className="structure-sentence">{row.sentence}</span>
                        )}
                      </td>
                      <td>
                        {row.sentence === null ? (
                          TEXT.structureNotWritten
                        ) : row.issues.length === 0 ? (
                          <strong>{TEXT.structureOk}</strong>
                        ) : (
                          <>
                            <strong>{TEXT.structureProblem}</strong>
                            <ul>
                              {row.issues.map((issue) => (
                                <li key={issue}>{TEXT.structureIssues[issue]}</li>
                              ))}
                            </ul>
                          </>
                        )}
                      </td>
                      {meaning !== null && (
                        <td>
                          {meaningItem === undefined || meaningItem === null ? (
                            "-"
                          ) : meaningItem.ok ? (
                            <>
                              <strong>{TEXT.structureOk}</strong> {meaningItem.reason}
                            </>
                          ) : (
                            <>
                              <strong>{TEXT.structureProblem}</strong> {meaningItem.reason}
                            </>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meaning !== null && meaningProvider !== null && (
            <p>
              {TEXT.structureCheckedBy}{" "}
              {meaningProvider === "groq" ? "Groq" : "Gemini"}
            </p>
          )}
        </>
      )}
    </section>
  );
}
