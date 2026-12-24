import { useState, useRef, useEffect } from "react";
import type { ReactNode } from "react";
import { TEXT } from "../data/siteText.ts";
import { checkGrammar, type Provider, type GrammarIssue } from "../data/grammarCheck.ts";
import "./GrammarCheck.css";

interface ResultData {
  text: string;
  provider: Provider;
  issues: GrammarIssue[];
}

interface GrammarCheckProps {
  text: string;
  onTextChange: (text: string) => void;
  children?: ReactNode;
}

export default function GrammarCheck(props: GrammarCheckProps) {
  const [checkingProvider, setCheckingProvider] = useState<Provider | null>(null);
  const [emptyError, setEmptyError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultData | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleCheck = async (provider: Provider) => {
    if (!props.text.trim()) {
      setEmptyError(true);
      return;
    }

    setEmptyError(false);
    setError(null);
    setResult(null);
    setCheckingProvider(provider);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const sentText = props.text;

    try {
      const issues = await checkGrammar(sentText, provider, controller.signal);
      setResult({ text: sentText, provider, issues });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (abortControllerRef.current === controller) {
        setCheckingProvider(null);
      }
    }
  };

  const renderMarkedText = (originalText: string, issues: GrammarIssue[]) => {
    const validIssues = issues.filter((i) => i.wrong && i.wrong.length > 0);
    if (validIssues.length === 0) {
      return originalText;
    }

    const lowerText = originalText.toLowerCase();
    const occurrences: { start: number; end: number }[] = [];

    for (const issue of validIssues) {
      const wrongLower = issue.wrong.toLowerCase();
      let index = lowerText.indexOf(wrongLower);
      while (index !== -1) {
        const end = index + issue.wrong.length;
        occurrences.push({ start: index, end });
        index = lowerText.indexOf(wrongLower, end);
      }
    }

    if (occurrences.length === 0) {
      return originalText;
    }

    occurrences.sort((a, b) => a.start - b.start);

    const nonOverlapping: { start: number; end: number }[] = [];
    let lastEnd = 0;
    for (const occ of occurrences) {
      if (occ.start >= lastEnd) {
        nonOverlapping.push(occ);
        lastEnd = occ.end;
      }
    }

    const pieces: (string | React.JSX.Element)[] = [];
    let currentIndex = 0;

    nonOverlapping.forEach((occ, i) => {
      if (occ.start > currentIndex) {
        pieces.push(originalText.slice(currentIndex, occ.start));
      }
      pieces.push(
        <mark key={i}>{originalText.slice(occ.start, occ.end)}</mark>
      );
      currentIndex = occ.end;
    });

    if (currentIndex < originalText.length) {
      pieces.push(originalText.slice(currentIndex));
    }

    return pieces;
  };

  return (
    <section className="grammar-check" aria-labelledby="grammar-check-title">
      <h2 id="grammar-check-title">{TEXT.grammarHeading}</h2>
      <p className="grammar-hint">{TEXT.grammarHint}</p>

      <label htmlFor="grammar-text">{TEXT.grammarLabel}</label>
      <textarea
        id="grammar-text"
        className="grammar-textarea"
        rows={8}
        maxLength={3000}
        value={props.text}
        onChange={(e) => {
          props.onTextChange(e.target.value);
          if (emptyError && e.target.value.trim()) {
            setEmptyError(false);
          }
        }}
      />

      <div className="grammar-actions">
        <button
          type="button"
          className="grammar-button grammar-button--primary"
          data-provider="groq"
          disabled={checkingProvider !== null}
          onClick={() => handleCheck("groq")}
        >
          {checkingProvider === "groq" ? TEXT.grammarChecking : TEXT.grammarGroqButton}
        </button>
        <button
          type="button"
          className="grammar-button"
          data-provider="gemini"
          disabled={checkingProvider !== null}
          onClick={() => handleCheck("gemini")}
        >
          {checkingProvider === "gemini" ? TEXT.grammarChecking : TEXT.grammarGeminiButton}
        </button>
        {props.children}
      </div>

      {emptyError && <p role="alert">{TEXT.grammarEmptyText}</p>}
      {error && <p role="alert" className="grammar-error">{error}</p>}

      {result && (
        <div className="grammar-result" role="status">
          <p>
            {TEXT.grammarCheckedBy} {result.provider === "groq" ? "Groq" : "Gemini"}
          </p>
          {result.issues.length === 0 ? (
            <p>{TEXT.grammarNoIssues}</p>
          ) : (
            <>
              <h3>
                {TEXT.grammarIssuesTitle} ({result.issues.length})
              </h3>
              <ul className="grammar-issues">
                {result.issues.map((issue, index) => (
                  <li key={index}>
                    <del>{issue.wrong}</del> → <ins>{issue.fix}</ins>{" "}
                    <span className="grammar-reason">{issue.reason}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="grammar-checked-text">
            {renderMarkedText(result.text, result.issues)}
          </p>
        </div>
      )}
    </section>
  );
}
