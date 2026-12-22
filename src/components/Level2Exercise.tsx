import { useState, useEffect } from "react";
import { TEXT } from "../data/siteText.ts";
import { fetchRound, checkAnswers, type Round, type CheckResult } from "../data/round.ts";
import { placeWord, removeWord, isComplete, type Placements } from "../lib/fillBlank.ts";
import WordBank from "./WordBank.tsx";
import SentenceCard from "./SentenceCard.tsx";
import "./FillBlankExercise.css";
import "./Level2Exercise.css";

interface Level2ExerciseProps {
  unit: number;
}

export default function Level2Exercise({ unit }: Level2ExerciseProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [round, setRound] = useState<Round | null>(null);
  const [placements, setPlacements] = useState<Placements>([]);
  const [selected, setSelected] = useState<string | null>(null);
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
    fetchRound(unit, controller.signal)
      .then((data) => {
        setRound(data);
        setPlacements(Array(data.questions.length).fill(null));
        setSelected(null);
        setStatus("ready");
      })
      .catch((err) => {
        if (err.name !== "AbortError") setStatus("error");
      });
    return () => controller.abort();
  }, [unit, attempt]);

  const usedWords = placements.filter((p): p is string => p !== null);

  const handleWordSelect = (word: string) => {
    if (usedWords.includes(word)) return;
    setSelected((prev) => (prev === word ? null : word));
  };

  const handleBlankClick = (index: number) => {
    setCheckError(false);
    if (selected !== null && placements[index] === null) {
      setPlacements((prev) => placeWord(prev, index, selected));
      setSelected(null);
    } else if (placements[index] !== null) {
      setPlacements((prev) => removeWord(prev, index));
    }
  };

  const handleDropWord = (index: number, word: string) => {
    setCheckError(false);
    setPlacements((prev) => placeWord(prev, index, word));
    setSelected(null);
  };

  const handleReset = () => {
    if (round) {
      setPlacements(Array(round.questions.length).fill(null));
      setSelected(null);
      setCheckResult(null);
      setCheckError(false);
    }
  };

  const handleCheck = async () => {
    if (!round || !isComplete(placements)) return;
    setCheckError(false);
    setChecking(true);

    const currentQuestionIds = round.questions.map((q) => q.id);
    const currentPlacements = [...placements];
    const currentKey = JSON.stringify([currentQuestionIds, currentPlacements]);

    const answers = round.questions.map((q, index) => ({
      id: q.id,
      word: placements[index] as string,
    }));

    try {
      const result = await checkAnswers(unit, "vocabulary", answers);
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
    placements,
  ]);
  const activeResult = checkResult && checkResult.key === currentKey ? checkResult.result : null;

  return (
    <div className="exercise">
      <p className="exercise-instruction">{TEXT.level2Instruction}</p>
      <p className="drag-hint">{TEXT.dragHint}</p>
      <WordBank words={round.words} usedWords={usedWords} selected={selected} onSelect={handleWordSelect} />
      <h3>{TEXT.sentencesHeading}</h3>
      <ol className="sentence-list">
        {round.questions.map((question, index) => {
          const itemResult = activeResult?.results.find((r) => r.id === question.id);
          return (
            <SentenceCard
              key={question.id}
              number={question.number}
              sentence={question.sentence}
              placed={placements[index]}
              result={itemResult ? (itemResult.correct ? "correct" : "wrong") : null}
              answer={itemResult?.answer ?? ""}
              onBlankClick={() => handleBlankClick(index)}
              onDropWord={(word) => handleDropWord(index, word)}
            />
          );
        })}
      </ol>
      <div className="exercise-actions">
        <button
          type="button"
          className="check-button"
          onClick={handleCheck}
          disabled={!isComplete(placements) || checking}
          aria-describedby={isComplete(placements) ? undefined : "check-hint"}
        >
          {TEXT.checkButton}
        </button>
        {!isComplete(placements) && (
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
