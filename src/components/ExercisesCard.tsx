import { SKILLS, TEXT } from "../data/siteText.ts";

interface Props {
  unit: number;
  skill: string;
}

export default function ExercisesCard({ unit, skill }: Props) {
  const skillTitle =
    SKILLS.find((s) => s.slug === skill)?.title ?? skill;

  const href = `#/unit-${unit}/${skill}/exercises`;

  return (
    <a className="card exercises-card" href={href}>
      <span className="card-title">{skillTitle} Exercises</span>
      <span className="card-hint">{TEXT.exercisesHint}</span>
    </a>
  );
}
