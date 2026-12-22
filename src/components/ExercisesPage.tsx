import { SKILLS, TEXT } from "../data/siteText.ts";
import { getExercises } from "../data/exercises.ts";
import FillBlankExercise from "./FillBlankExercise.tsx";
import Level2Exercise from "./Level2Exercise.tsx";
import OpinionExercise from "./OpinionExercise.tsx";
import GrammarRoundExercise from "./GrammarRoundExercise.tsx";

type Props = {
  unit: number;
  skill: string;
  level: number;
};

export default function ExercisesPage({ unit, skill, level }: Props) {
  const skillTitle = SKILLS.find((s) => s.slug === skill)?.title ?? skill;
  const exercisesData = getExercises(unit, skill);
  const level1 = exercisesData?.levels.find((l) => l.level === 1);

  const handleBackToLevel1 = () => {
    window.location.hash = `#/unit-${unit}/${skill}/exercises`;
  };

  let body: React.ReactNode;

  if (level === 2) {
    if (skill === "vocabulary") {
      body = (
        <>
          <h2 className="level-title">{TEXT.levelTwoTitle}</h2>
          <Level2Exercise key={`${unit}-${skill}`} unit={unit} />
          <button
            type="button"
            className="back-level-button"
            onClick={handleBackToLevel1}
          >
            {TEXT.backToLevelOne}
          </button>
        </>
      );
    } else if (skill === "grammar") {
      body = (
        <>
          <h2 className="level-title">{TEXT.levelTwoTitle}</h2>
          <GrammarRoundExercise key={`${unit}-${skill}`} unit={unit} />
          <button
            type="button"
            className="back-level-button"
            onClick={handleBackToLevel1}
          >
            {TEXT.backToLevelOne}
          </button>
        </>
      );
    } else if (exercisesData?.opinion) {
      body = (
        <>
          <h2 className="level-title">{TEXT.levelTwoTitle}</h2>
          <OpinionExercise
            key={`${unit}-${skill}`}
            opinion={exercisesData.opinion}
          />
          <button
            type="button"
            className="back-level-button"
            onClick={handleBackToLevel1}
          >
            {TEXT.backToLevelOne}
          </button>
        </>
      );
    } else {
      body = (
        <>
          <div className="practice-placeholder">
            <p>{TEXT.exercisesPlaceholder}</p>
          </div>
          <button
            type="button"
            className="back-level-button"
            onClick={handleBackToLevel1}
          >
            {TEXT.backToLevelOne}
          </button>
        </>
      );
    }
  } else {
    if (level1) {
      body = (
        <>
          <h2 className="level-title">{TEXT.levelTitle}</h2>
          <FillBlankExercise
            key={`${unit}-${skill}`}
            instruction={level1.instruction}
            items={level1.items}
            onNextLevel={
              skill === "vocabulary" ||
              skill === "grammar" ||
              !!exercisesData?.opinion
                ? () => {
                    window.location.hash = `#/unit-${unit}/${skill}/exercises/level-2`;
                  }
                : undefined
            }
          />
        </>
      );
    } else {
      body = (
        <div className="practice-placeholder">
          <p>{TEXT.exercisesPlaceholder}</p>
        </div>
      );
    }
  }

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
      {body}
    </main>
  );
}
