import type { GrammarNote } from "../data/grammarNote.ts";
import { TEXT } from "../data/siteText.ts";
import "./GrammarNote.css";

type Props = {
  note: GrammarNote;
};

export default function GrammarNoteComponent({ note }: Props) {
  return (
    <>
      <section className="grammar-note-block">
        <h2>{TEXT.grammarStructuresTitle}</h2>
        <div className="grammar-note-scroll">
          <table className="grammar-note-table">
            <thead>
              <tr>
                <th scope="col">{TEXT.colNumber}</th>
                <th scope="col">{TEXT.grammarColStructure}</th>
                <th scope="col">{TEXT.grammarColForm}</th>
                <th scope="col">{TEXT.grammarColMeaning}</th>
                <th scope="col">{TEXT.grammarColExample}</th>
              </tr>
            </thead>
            <tbody>
              {note.structures.map((s) => (
                <tr key={s.number}>
                  <td>{s.number}</td>
                  <td>
                    <strong>{s.structure}</strong>
                  </td>
                  <td>{s.form}</td>
                  <td>{s.meaning}</td>
                  <td>{s.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grammar-note-block">
        <h2>{TEXT.grammarUsageTitle}</h2>
        {note.usage.map((u) => (
          <article className="grammar-usage" key={u.number}>
            <h3>
              {u.number}. {u.title}
            </h3>
            <ul>
              {u.lines.map((line, idx) => (
                <li key={idx}>{line}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="grammar-note-block">
        <h2>{TEXT.grammarNotesTitle}</h2>
        <ul>
          {note.notes.map((n, idx) => (
            <li key={idx}>{n}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
