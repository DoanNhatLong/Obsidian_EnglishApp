import { useState } from "react";
import { TEXT } from "../data/siteText.ts";

type Props = {
  number: number;
  sentence: string;
  placed: string | null;
  colorIndex: number | null;
  result: "correct" | "wrong" | null;
  answer: string;
  onBlankClick: () => void;
  onDropWord: (word: string) => void;
};

export default function SentenceCard({
  number,
  sentence,
  placed,
  colorIndex,
  result,
  answer,
  onBlankClick,
  onDropWord
}: Props) {
  const [before, after] = sentence.split("___");
  const [isOver, setIsOver] = useState(false);
  const ariaLabel = `${TEXT.blankLabel} ${number}` + (placed ? ` ${placed}` : "");

  const resultClass = result
    ? result === "correct"
      ? " is-correct"
      : " is-wrong"
    : "";

  const handleDragOver = (event: React.DragEvent<HTMLLIElement>) => {
    if (placed === null) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      setIsOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsOver(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLLIElement>) => {
    if (placed === null) {
      event.preventDefault();
      const word = event.dataTransfer.getData("text/plain");
      setIsOver(false);
      if (word) {
        onDropWord(word);
      }
    }
  };

  return (
    <li
      className={`sentence-card${resultClass}${isOver ? " is-over" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <span className="sentence-number">{number}. </span>
      {before}
      <button
        type="button"
        className={`blank${placed ? " is-filled" : ""}${colorIndex !== null ? ` word-color-${colorIndex}` : ""}`}
        onClick={onBlankClick}
        aria-label={ariaLabel}
      >
        {placed ?? TEXT.emptyBlank}
      </button>
      {after}
      {result && (
        <>
          <span className="result-label">
            {result === "correct" ? TEXT.correctLabel : TEXT.wrongLabel}
          </span>
          {result === "wrong" && (
            <p className="answer-note">
              {TEXT.answerLabel}: {answer}
            </p>
          )}
        </>
      )}
    </li>
  );
}
