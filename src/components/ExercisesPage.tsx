import { SKILLS, TEXT } from "../data/siteText.ts";

type Props = {
  unit: number;
  skill: string;
};

export default function ExercisesPage({ unit, skill }: Props) {
  const skillTitle = SKILLS.find((s) => s.slug === skill)?.title ?? skill;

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
      <div className="practice-placeholder">
        <p>{TEXT.exercisesPlaceholder}</p>
      </div>
    </main>
  );
}
