import { SKILLS, TEXT } from "../data/siteText.ts";
import { getExercises } from "../data/exercises.ts";
import FillBlankExercise from "./FillBlankExercise.tsx";
import Level2Exercise from "./Level2Exercise.tsx";
import { useState } from "react";

type Props = {
  unit: number;
  skill: string;
};

export default function ExercisesPage({ unit, skill }: Props) {
  const skillTitle = SKILLS.find((s) => s.slug === skill)?.title ?? skill;
  const exercisesData = getExercises(unit, skill);
  const level1 = exercisesData?.levels.find((l) => l.level === 1);
  const [level, setLevel] = useState<number>(1);

  return (
    <main className="page page--exercises" data-skill={skill}>
      <header className="practice-banner">
        <a className="back-link" href={`#/unit-${unit}/${skill}`}>
          {TEXT.backToUnit}
        </a>
        <span className="chip chip--practice">{TEXT.practiceChip}</span>
        <h1 className="page-title">
          Unit {unit} - {skillTitle} Exercises
        </h1>
      </header>
      {level === 1 ? (
        level1 ? (
          <>
            <h2 className="level-title">{TEXT.levelTitle}</h2>
            <FillBlankExercise
              key={`${unit}-${skill}`}
              instruction={level1.instruction}
              items={level1.items}
              onNextLevel={() => setLevel(2)}
            />
          </>
        ) : (
          <div className="practice-placeholder">
            <p>{TEXT.exercisesPlaceholder}</p>
          </div>
        )
      ) : (
        <>
          <h2 className="level-title">{TEXT.levelTwoTitle}</h2>
          <Level2Exercise key={`${unit}-${skill}`} unit={unit} />
          <button type="button" className="back-level-button" onClick={() => setLevel(1)}>
            {TEXT.backToLevelOne}
          </button>
        </>
      )}
    </main>
  );
}
