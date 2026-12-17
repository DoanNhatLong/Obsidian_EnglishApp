import { SKILLS, TEXT } from "../data/siteText.ts";
import { getVocabulary } from "../data/vocabulary.ts";
import VocabularyTable from "./VocabularyTable.tsx";
import ExercisesCard from "./ExercisesCard.tsx";

interface Props {
  unit: number;
  skill: string;
}

export default function UnitPage({ unit, skill }: Props) {
  const vocabData = getVocabulary(unit);
  const hasVocabContent = skill === "vocabulary" && vocabData !== undefined;

  return (
    <main className="page">
      <a className="back-link" href="#/">{TEXT.backHome}</a>
      <h1 className="page-title">Unit {unit}</h1>

      <nav aria-label={TEXT.unitNav}>
        <ul className="skill-nav">
          {SKILLS.map((s) => (
            <li key={s.slug}>
              <a
                className="skill-link"
                href={`#/unit-${unit}/${s.slug}`}
                aria-current={s.slug === skill ? "page" : undefined}
              >
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section className="skill-content">
        {hasVocabContent ? (
          <VocabularyTable words={vocabData!.words} />
        ) : (
          <p>{TEXT.noContent}</p>
        )}
      </section>

      <ExercisesCard unit={unit} skill={skill} />
    </main>
  );
}
