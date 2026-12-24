import { useState } from "react";
import { TEXT } from "../data/siteText.ts";
import { getWritingTopics } from "../data/writingTopics.ts";
import GrammarCheck from "./GrammarCheck.tsx";
import "./WritingLivePage.css";

type Props = {
  unit: number;
};

export default function WritingLivePage({ unit }: Props) {
  const data = getWritingTopics(unit);
  const topics = data?.topics ?? [];

  const [selectedTopicNumber, setSelectedTopicNumber] = useState<number>(
    topics.length > 0 ? topics[0].number : 0
  );

  const selectedTopic = topics.find((t) => t.number === selectedTopicNumber) ?? topics[0];

  const handleRandomTopic = () => {
    if (topics.length <= 1) return;
    const available = topics.filter((t) => t.number !== selectedTopicNumber);
    const randomIndex = Math.floor(Math.random() * available.length);
    setSelectedTopicNumber(available[randomIndex].number);
  };

  return (
    <main className="page page--exercises" data-skill="writing">
      <header className="practice-banner">
        <a className="back-link" href={`#/unit-${unit}/writing`}>
          {TEXT.backToUnit}
        </a>
        <span className="chip chip--practice">{TEXT.practiceChip}</span>
        <h1 className="page-title">
          Unit {unit} - {TEXT.writingLiveTitle}
        </h1>
      </header>
      <p className="live-hint">{TEXT.writingLiveHint}</p>
      {topics.length === 0 ? (
        <p>{TEXT.topicsEmpty}</p>
      ) : (
        <>
          <div className="topic-controls">
            <label htmlFor="topic-select">{TEXT.topicLabel}</label>
            <select
              id="topic-select"
              className="topic-select"
              value={selectedTopicNumber}
              onChange={(e) => setSelectedTopicNumber(Number(e.target.value))}
            >
              {topics.map((topic) => {
                const snippet =
                  topic.text.length > 70
                    ? topic.text.slice(0, 70) + "..."
                    : topic.text;
                return (
                  <option key={topic.number} value={topic.number}>
                    {topic.number}. {snippet}
                  </option>
                );
              })}
            </select>
            {topics.length > 1 && (
              <button
                type="button"
                className="topic-random-button"
                onClick={handleRandomTopic}
              >
                {TEXT.topicRandom}
              </button>
            )}
          </div>
          {selectedTopic && (
            <section className="topic-card" aria-live="polite">
              <h2>{TEXT.topicYours}</h2>
              <p>{selectedTopic.text}</p>
            </section>
          )}
          <GrammarCheck />
        </>
      )}
    </main>
  );
}
