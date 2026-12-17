import type { ExerciseItem } from "../data/exercises.ts";
import { TEXT } from "../data/siteText.ts";
import { shuffle, placeWord, removeWord, isComplete, gradeAnswers, type Placements } from "../lib/fillBlank.ts";
import WordBank from "./WordBank.tsx";
import SentenceCard from "./SentenceCard.tsx";
import "./FillBlankExercise.css";
import { useState } from "react";

interface FillBlankExerciseProps {
  instruction: string;
  items: ExerciseItem[];
  onNextLevel: () => void;
}

export default function FillBlankExercise({ instruction, items, onNextLevel }: FillBlankExerciseProps) {
  const initialWords = items.map((item) => item.answer);
  const [words] = useState(() => shuffle(initialWords));
  const [placements, setPlacements] = useState<Placements>(Array(items.length).fill(null));
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const colorIndexes: Record<string, number> = {};
  items.forEach((item, index) => {
    colorIndexes[item.answer] = index;
  });

  const usedWords = placements.filter((p): p is string => p !== null);

  const handleWordSelect = (word: string) => {
    if (usedWords.includes(word)) return;
    setSelected((prev) => (prev === word ? null : word));
  };

  const handleBlankClick = (index: number) => {
    if (selected !== null && placements[index] === null) {
      setPlacements((prev) => placeWord(prev, index, selected));
      setSelected(null);
      setChecked(false);
    } else if (placements[index] !== null) {
      setPlacements((prev) => removeWord(prev, index));
      setChecked(false);
    }
  };

  const handleDropWord = (index: number, word: string) => {
    setPlacements((prev) => placeWord(prev, index, word));
    setSelected(null);
    setChecked(false);
  };

  const handleCheck = () => {
    if (isComplete(placements)) {
      setChecked(true);
    }
  };

  const handleReset = () => {
    setPlacements(Array(items.length).fill(null));
    setSelected(null);
    setChecked(false);
  };

  const graded = checked ? gradeAnswers(items, placements) : null;
  const allCorrect = graded !== null && graded.score === items.length;

  return (
    <div className="exercise">
      <p className="exercise-instruction">{instruction}</p>
      <p className="drag-hint">{TEXT.dragHint}</p>
      <WordBank words={words} usedWords={usedWords} selected={selected} colorIndexes={colorIndexes} onSelect={handleWordSelect} />
      <h3>{TEXT.sentencesHeading}</h3>
      <ol className="sentence-list">
        {items.map((item, index) => (
          <SentenceCard
            key={item.number}
            number={item.number}
            sentence={item.sentence}
            placed={placements[index]}
            colorIndex={placements[index] === null ? null : colorIndexes[placements[index]]}
            result={graded ? graded.results[index] : null}
            answer={item.answer}
            onBlankClick={() => handleBlankClick(index)}
            onDropWord={(word) => handleDropWord(index, word)}
          />
        ))}
      </ol>
      <div className="exercise-actions">
        <button
          type="button"
          className="check-button"
          onClick={handleCheck}
          disabled={!isComplete(placements)}
          aria-describedby={isComplete(placements) ? undefined : "check-hint"}
        >
          {TEXT.checkButton}
        </button>
        {!isComplete(placements) && <p className="check-hint" id="check-hint">{TEXT.checkHint}</p>}
        <button type="button" className="reset-button" onClick={handleReset}>
          {TEXT.resetButton}
        </button>
      </div>
      {graded && (
        <p className="score" role="status">
          {TEXT.scoreLabel}: {graded.score}/{items.length}
        </p>
      )}
      <button
        type="button"
        className="next-level-button"
        onClick={onNextLevel}
        disabled={!allCorrect}
        aria-describedby={allCorrect ? undefined : "next-level-hint"}
      >
        {TEXT.nextLevelButton}
      </button>
      {!allCorrect && <p className="next-level-hint" id="next-level-hint">{TEXT.nextLevelHint}</p>}
    </div>
  );
}
