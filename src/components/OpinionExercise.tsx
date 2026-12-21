import { useState } from "react";
import type { Opinion } from "../data/exercises.ts";
import { TEXT } from "../data/siteText.ts";
import "./OpinionExercise.css";

interface Props {
  opinion: Opinion;
}

export default function OpinionExercise({ opinion }: Props) {
  const [side, setSide] = useState<"agree" | "disagree" | null>(null);

  const handleClick = (chosen: "agree" | "disagree") => () => setSide(chosen);

  const sentences = side === "agree" ? opinion.agree : side === "disagree" ? opinion.disagree : [];

  return (
    <div className="opinion">
      <p className="opinion-question">{opinion.question}</p>
      <p>{TEXT.opinionPrompt}</p>
      <button
        type="button"
        className="side-button"
        aria-pressed={side === "agree"}
        onClick={handleClick("agree")}
      >
        {TEXT.agreeButton}
      </button>
      <button
        type="button"
        className="side-button"
        aria-pressed={side === "disagree"}
        onClick={handleClick("disagree")}
      >
        {TEXT.disagreeButton}
      </button>

      {side && (
        <>
          <h3>{TEXT.starterHeading}</h3>
          <ol className="starter-list">
            {sentences.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
