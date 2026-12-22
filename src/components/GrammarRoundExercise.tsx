import { useState, useEffect } from "react";
import { TEXT } from "../data/siteText.ts";
import { fetchRound, checkAnswers, type Round, type CheckResult } from "../data/round.ts";
import "./FillBlankExercise.css";
import "./Level2Exercise.css";
import "./GrammarRoundExercise.css";

interface GrammarRoundExerciseProps {
  unit: number;
}

export default function GrammarRoundExercise({ unit }: GrammarRoundExerciseProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [round, setRound] = useState<Round | null>(null);
  const [choices, setChoices] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [checkResult, setCheckResult] = useState<{ key: string; result: CheckResult } | null>(null);
  const [checkError, setCheckError] = useState(false);
  const [checking, setChecking] = useState(false);

  const reload = () => {
    setStatus("loading");
    setCheckResult(null);
    setCheckError(false);
    setAttempt((a) => a + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchRound(unit, controller.signal, "grammar")
      .then((data) => {
        setRound(data);
        setChoices(Array(data.questions.length).fill(null));
        setStatus("ready");
      })
      .catch((err) => {
        if (err.name !== "AbortError") setStatus("error");
      });
    return () => controller.abort();
  }, [unit, attempt]);

  const isComplete = (arr: (string | null)[]) => arr.every((c) => c !== null);

  const handleReset = () => {
    if (round) {
      setChoices(Array(round.questions.length).fill(null));
      setCheckResult(null);
      setCheckError(false);
    }
  };

  const handleCheck = async () => {
    if (!round || !isComplete(choices)) return;
    setCheckError(false);
    setChecking(true);

    const currentQuestionIds = round.questions.map((q) => q.id);
    const currentChoices = [...choices];
    const currentKey = JSON.stringify([currentQuestionIds, currentChoices]);

    const answers = round.questions.map((q, index) => ({
      id: q.id,
      word: choices[index] as string,
    }));

    try {
      const result = await checkAnswers(unit, "grammar", answers);
      setCheckResult({ key: currentKey, result });
    } catch {
      setCheckError(true);
    } finally {
      setChecking(false);
    }
  };

  if (status === "loading") {
    return <p className="round-status" role="status">{TEXT.roundLoading}</p>;
  }

  if (status === "error") {
    return (
      <div className="round-error" role="alert">
        <p>{TEXT.roundError}</p>
        <button type="button" className="reset-button" onClick={reload}>
          {TEXT.roundRetry}
        </button>
      </div>
    );
  }

  if (!round || round.questions.length === 0) {
    return (
      <>
        <p className="round-status">{TEXT.roundEmpty}</p>
        <button type="button" className="reset-button new-round-button" onClick={reload}>
          {TEXT.newRoundButton}
        </button>
      </>
    );
  }

  const currentKey = JSON.stringify([
    round.questions.map((q) => q.id),
    choices,
  ]);
  const activeResult = checkResult && checkResult.key === currentKey ? checkResult.result : null;

  return (
    <div className="exercise">
      <p className="exercise-instruction">{TEXT.grammarRoundInstruction}</p>
      <ol className="choice-list">
        {round.questions.map((question, index) => {
          const chosen = choices[index];
          const [before, after] = question.sentence.split("___");
          const itemResult = activeResult?.results.find((r) => r.id === question.id);
          const liClass = `choice-card${itemResult ? (itemResult.correct ? " is-correct" : " is-wrong") : ""}`;
          return (
            <li key={question.id} className={liClass}>
              <span>
                {question.number}. {before}{chosen ? <strong className="choice-blank">{chosen}</strong> : "___"}{after}
              </span>
              <div role="group" aria-label={`${TEXT.blankLabel} ${question.number}`}>
                {question.options?.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className="choice-button"
                    aria-pressed={chosen === option}
                    onClick={() => {
                      setCheckError(false);
                      setChoices((prev) => {
                        const next = [...prev];
                        next[index] = option;
                        return next;
                      });
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {itemResult && (
                <span className="result-label">
                  {itemResult.correct ? TEXT.correctLabel : TEXT.wrongLabel}
                </span>
              )}
              {itemResult && !itemResult.correct && (
                <p className="answer-note">
                  {TEXT.answerLabel}: {itemResult.answer}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <p className="round-status" role="status">
        {TEXT.grammarAnswered}: {choices.filter((c) => c !== null).length}/{round.questions.length}
      </p>
      <div className="exercise-actions">
        <button
          type="button"
          className="check-button"
          onClick={handleCheck}
          disabled={!isComplete(choices) || checking}
          aria-describedby={isComplete(choices) ? undefined : "check-hint"}
        >
          {TEXT.checkButton}
        </button>
        {!isComplete(choices) && (
          <p className="check-hint" id="check-hint">{TEXT.checkHint}</p>
        )}
        <button type="button" className="reset-button" onClick={handleReset}>
          {TEXT.resetButton}
        </button>
        <button
          type="button"
          className="reset-button new-round-button"
          onClick={reload}
        >
          {TEXT.newRoundButton}
        </button>
      </div>
      {checkError && <p role="alert">{TEXT.checkError}</p>}
      {activeResult && (
        <p className="score" role="status">
          {TEXT.scoreLabel}: {activeResult.score}/{activeResult.total}
        </p>
      )}
    </div>
  );
}
