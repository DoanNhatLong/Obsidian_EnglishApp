import { TEXT } from "../data/siteText.ts";

interface WordBankProps {
  words: string[];
  usedWords: string[];
  selected: string | null;
  onSelect: (word: string) => void;
}

export default function WordBank({
  words,
  usedWords,
  selected,
  onSelect,
}: WordBankProps) {
  return (
    <section className="word-bank">
      <h3>{TEXT.wordBankHeading}</h3>
      <ul>
        {words.map((word) => {
          const isUsed = usedWords.includes(word);
          const isSelected = selected === word;
          const classNames = [
            "word-card",
            isUsed ? "is-used" : "",
            isSelected ? "is-selected" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <li key={word}>
              <button
                type="button"
                className={classNames}
                disabled={isUsed}
                aria-pressed={isSelected || undefined}
                draggable={!isUsed}
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", word);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onClick={() => onSelect(word)}
              >
                {word}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
