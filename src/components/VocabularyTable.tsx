import "./VocabularyTable.css";
import type { VocabularyWord } from "../data/vocabulary.ts";
import { TEXT } from "../data/siteText.ts";

function speak(text: string) {
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  window.speechSynthesis.speak(u);
}

type Props = {
  words: VocabularyWord[];
};

type BlockProps = {
  title: string;
  words: VocabularyWord[];
  variant: "key" | "other";
};

function Block({ title, words, variant }: BlockProps) {
  return (
    <section className={"vocab-block vocab-block--" + variant}>
      <h2>{title}</h2>
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label={TEXT.tableScrollLabel}
      >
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
                <td>
                  {w.word}
                  {"speechSynthesis" in window && (
                    <button
                      type="button"
                      className="speak-button"
                      aria-label={`${TEXT.speakLabel} ${w.word}`}
                      onClick={() => speak(w.word)}
                    >
                      🔊
                    </button>
                  )}
                </td>
                <td>{w.type}</td>
                <td>{w.meaning}</td>
                <td>{w.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function VocabularyTable({ words }: Props) {
  const keyWords = words.filter((w) => w.isKey);
  if (keyWords.length === 0) {
    return <Block title={TEXT.allWords} words={words} variant="other" />;
  }

  const otherWords = words.filter((w) => !w.isKey);
  return (
    <>
      <Block title={TEXT.keyWords} words={keyWords} variant="key" />
      <Block title={TEXT.otherWords} words={otherWords} variant="other" />
    </>
  );
}
