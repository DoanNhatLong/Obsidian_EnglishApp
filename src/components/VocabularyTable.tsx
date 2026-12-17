import type { VocabularyWord } from "../data/vocabulary";
import { TEXT } from "../data/siteText";

type Props = {
  words: VocabularyWord[];
};

function Block({ title, words }: { title: string; words: VocabularyWord[] }) {
  return (
    <>
      <h2>{title}</h2>
      <div className="table-scroll" tabIndex={0} role="region" aria-label={TEXT.tableScrollLabel}>
        <table className="vocab-table">
          <thead>
            <tr>
              <th scope="col">{TEXT.colNumber}</th>
              <th scope="col">{TEXT.colWord}</th>
              <th scope="col">{TEXT.colType}</th>
              <th scope="col">{TEXT.colMeaning}</th>
              <th scope="col">{TEXT.colExample}</th>
            </tr>
          </thead>
          <tbody>
            {words.map((w) => (
              <tr key={w.number}>
                <td>{w.number}</td>
                <td>{w.word}</td>
                <td>{w.type}</td>
                <td>{w.meaning}</td>
                <td>{w.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function VocabularyTable({ words }: Props) {
  const keyWords = words.filter((w) => w.isKey);
  const otherWords = words.filter((w) => !w.isKey);
  return (
    <>
      <Block title={TEXT.keyWords} words={keyWords} />
      <Block title={TEXT.otherWords} words={otherWords} />
    </>
  );
}
