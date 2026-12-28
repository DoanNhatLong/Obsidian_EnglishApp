import { SKILLS, TEXT } from "../data/siteText.ts";
import { getVocabulary } from "../data/vocabulary.ts";
import { getGrammarNote } from "../data/grammarNote.ts";
import VocabularyTable from "./VocabularyTable.tsx";
import GrammarNote from "./GrammarNote.tsx";
import ExercisesCard from "./ExercisesCard.tsx";

interface Props {
  unit: number;
  skill: string;
}

export default function UnitPage({ unit, skill }: Props) {
  const vocabData = getVocabulary(unit, skill);
  const grammarNote = skill === "grammar" ? getGrammarNote(unit) : undefined;

  return (
    <main className="page page--unit" data-skill={skill}>
      <header className="study-bar">
        <a className="back-link" href="#/">{TEXT.backHome}</a>
        <span className="chip">{TEXT.studyChip}</span>
      </header>

      <h1 className="page-title">Unit {unit}</h1>

      <nav aria-label={TEXT.unitNav}>
        <ul className="skill-nav">
          {SKILLS.map((s) => (
            <li key={s.slug}>
              <a
                className="skill-link"
                href={`#/unit-${unit}/${s.slug}`}
                data-skill={s.slug}
                aria-current={s.slug === skill ? "page" : undefined}
              >
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section className="skill-content">
        {vocabData ? (
          <VocabularyTable words={vocabData.words} />
        ) : grammarNote ? (
          <GrammarNote note={grammarNote} />
        ) : (
          <p>{TEXT.noContent}</p>
        )}
      </section>

      <ExercisesCard unit={unit} skill={skill} />
      {skill === "writing" && (
        <a className="card exercises-card" href={`#/unit-${unit}/writing/live`}>
          <span className="card-title">{TEXT.writingLiveTitle}</span>
          <span className="card-hint">{TEXT.writingLiveHint}</span>
        </a>
      )}
    </main>
  );
}
