import { SKILLS, TEXT } from "../data/siteText.ts";

type Props = {
  unit: number;
  skill: string;
};

export default function ExercisesPage({ unit, skill }: Props) {
  const skillTitle = SKILLS.find((s) => s.slug === skill)?.title ?? skill;

  return (
    <main className="page">
      <a className="back-link" href={`#/unit-${unit}/${skill}`}>
        {TEXT.backToUnit}
      </a>
      <h1 className="page-title">
        Unit {unit} - {skillTitle} Exercises
      </h1>
      <p>{TEXT.exercisesPlaceholder}</p>
    </main>
  );
}
