import { useState } from "react";
import { TEXT } from "../data/siteText.ts";
import { getReadingQuiz } from "../data/readingQuiz.ts";
import { gradeReading, type ReadingAnswers } from "../lib/readingQuiz.ts";
import "./ReadingQuizPage.css";

interface ReadingQuizPageProps {
  id: number;
}

export default function ReadingQuizPage({ id }: ReadingQuizPageProps) {
  const quiz = getReadingQuiz(id);

  const [answers, setAnswers] = useState<ReadingAnswers>({});
  const [checked, setChecked] = useState<boolean>(false);
  const [open, setOpen] = useState<Record<number, boolean>>({});

  if (!quiz) {
    return (
      <main className="page page--reading-quiz">
        <a className="back-link" href="#/">
          {TEXT.backHome}
        </a>
        <h1 className="page-title">{TEXT.notFoundTitle}</h1>
        <p>{TEXT.noContent}</p>
      </main>
    );
  }

  const result = checked ? gradeReading(quiz, answers) : null;

  const handleAnswerChange = (key: string, value: string | string[]) => {
    if (checked) return;
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleCheck = () => {
    setChecked(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRetry = () => {
    setAnswers({});
    setChecked(false);
    setOpen({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleOpen = (n: number) => {
    setOpen((prev) => ({ ...prev, [n]: !prev[n] }));
  };

  const renderExplanationBlock = (n: number) => {
    if (!checked || !quiz.explanations) return null;
    const exp = quiz.explanations.find((e) => e.number === n);
    if (!exp) return null;

    const isOpen = open[n] === true;

    return (
      <>
        <button
          type="button"
          className="reading-explain-button"
          aria-expanded={isOpen}
          onClick={() => toggleOpen(n)}
        >
          {isOpen ? TEXT.readingQuizHideExplain : TEXT.readingQuizExplain}
        </button>
        {isOpen && (
          <div className="reading-explanation">
            <p>
              <strong>{TEXT.readingQuizWhy}: </strong>
              {exp.why}
            </p>
            <p>
              <strong>{TEXT.readingQuizWhere}: </strong>
              {exp.where}
            </p>
            <p>
              <strong>{TEXT.readingQuizTip}: </strong>
              {exp.tip}
            </p>
          </div>
        )}
      </>
    );
  };

  return (
    <main className="page page--reading-quiz">
      <a className="back-link" href="#/">
        {TEXT.backHome}
      </a>
      <h1 className="page-title">{quiz.title}</h1>

      <div className="reading-layout">
        <section className="reading-passage">
          <h2>{TEXT.readingQuizPassageTitle}</h2>
          {quiz.passage.map((para, idx) => {
            const n = idx + 1;
            return (
              <p key={n}>
                <strong>
                  {TEXT.readingQuizParagraph} {n}:
                </strong>{" "}
                {para}
              </p>
            );
          })}
        </section>

        <section className="reading-questions">
          <h2>{TEXT.readingQuizQuestionsTitle}</h2>

          {checked && result && (
            <div className="quiz-result" role="status">
              <p className="quiz-result-summary">
                {TEXT.readingQuizScore}: {result.correct} / {result.total}
              </p>
              <button
                type="button"
                className="quiz-button"
                onClick={handleRetry}
              >
                {TEXT.readingQuizRetry}
              </button>
            </div>
          )}

          {quiz.groups.map((group) => {
            if (group.kind === "tfng") {
              return (
                <div key={`group-${group.from}`} className="reading-group-block">
                  <h3>
                    {TEXT.readingQuizQuestionLabel}s {group.from}-{group.to}
                  </h3>
                  <p>{group.instruction}</p>
                  <ol start={group.from}>
                    {group.items.map((item) => {
                      const mark = result?.marks.find((m) => m.number === item.number);
                      const isOk = mark ? mark.correct : false;

                      let liClass = "reading-q";
                      if (checked) {
                        liClass += isOk ? " reading-q--ok" : " reading-q--bad";
                      }

                      return (
                        <li key={item.number} className={liClass}>
                          <fieldset className="quiz-fieldset">
                            <legend className="quiz-legend">
                              <strong>{item.statement}</strong>
                            </legend>
                            {(["TRUE", "FALSE", "NOT GIVEN"] as const).map((val) => {
                              const qKey = String(item.number);
                              const isChosen = answers[qKey] === val;
                              return (
                                <label key={val} className="quiz-option-label">
                                  <input
                                    type="radio"
                                    name={`q-${item.number}`}
                                    value={val}
                                    checked={isChosen}
                                    disabled={checked}
                                    onChange={(e) =>
                                      handleAnswerChange(qKey, e.target.value)
                                    }
                                  />
                                  <span>{val}</span>
                                </label>
                              );
                            })}
                          </fieldset>
                          {checked && mark && (
                            <div className="quiz-feedback">
                              {mark.correct ? (
                                <span className="quiz-mark">
                                  {TEXT.readingQuizCorrect}
                                </span>
                              ) : (
                                <>
                                  <span className="quiz-mark">
                                    {TEXT.readingQuizWrong}
                                  </span>
                                  <p>
                                    {TEXT.readingQuizYourAnswer}:{" "}
                                    {mark.given ? mark.given : TEXT.readingQuizNoAnswer}
                                  </p>
                                  <p>
                                    {TEXT.readingQuizCorrectAnswer}: {mark.expected}
                                  </p>
                                </>
                              )}
                            </div>
                          )}
                          {renderExplanationBlock(item.number)}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            }

            if (group.kind === "summary") {
              return (
                <div key={`group-${group.from}`} className="reading-group-block">
                  <h3>
                    {TEXT.readingQuizQuestionLabel}s {group.from}-{group.to}
                  </h3>
                  <p>{group.instruction}</p>
                  <h4>{group.title}</h4>
                  <div className="reading-summary-text">
                    {group.text.split(/___ \((\d+)\)/).map((part, index) => {
                      if (index % 2 === 1) {
                        const n = Number(part);
                        const qKey = String(n);
                        const mark = result?.marks.find((m) => m.number === n);
                        const isOk = mark ? mark.correct : false;

                        return (
                          <span key={n} className="reading-summary-input-wrapper">
                            <span className="reading-summary-num">({n})</span>
                            <input
                              type="text"
                              aria-label={`${TEXT.readingQuizQuestionLabel} ${n}`}
                              autoComplete="off"
                              spellCheck={false}
                              disabled={checked}
                              value={typeof answers[qKey] === "string" ? (answers[qKey] as string) : ""}
                              onChange={(e) => handleAnswerChange(qKey, e.target.value)}
                            />
                            {checked && mark && (
                              <span
                                className={`quiz-feedback-inline ${
                                  isOk ? "reading-q--ok" : "reading-q--bad"
                                }`}
                              >
                                {mark.correct ? (
                                  <span className="quiz-mark">
                                    {TEXT.readingQuizCorrect}
                                  </span>
                                ) : (
                                  <>
                                    <span className="quiz-mark">
                                      {TEXT.readingQuizWrong}
                                    </span>{" "}
                                    ({TEXT.readingQuizYourAnswer}:{" "}
                                    {mark.given ? mark.given : TEXT.readingQuizNoAnswer},{" "}
                                    {TEXT.readingQuizCorrectAnswer}: {mark.expected})
                                  </>
                                )}
                              </span>
                            )}
                            {renderExplanationBlock(n)}
                          </span>
                        );
                      }
                      return <span key={index}>{part}</span>;
                    })}
                  </div>
                </div>
              );
            }

            if (group.kind === "pick") {
              const pickKey = `pick-${group.from}`;
              const rawGiven = answers[pickKey];
              const chosen = Array.isArray(rawGiven)
                ? rawGiven
                : typeof rawGiven === "string" && rawGiven !== ""
                ? [rawGiven]
                : [];
              const maxAllowed = group.answers.length;

              // Check group marks
              const groupMarks = result?.marks.filter(
                (m) => m.number >= group.from && m.number <= group.to
              );
              const allOk = groupMarks ? groupMarks.every((m) => m.correct) : false;
              const someMark = groupMarks && groupMarks.length > 0;
              const firstMark = groupMarks ? groupMarks[0] : undefined;

              let groupDivClass = "reading-q";
              if (checked) {
                groupDivClass += allOk ? " reading-q--ok" : " reading-q--bad";
              }

              return (
                <div key={`group-${group.from}`} className="reading-group-block">
                  <h3>
                    {TEXT.readingQuizQuestionLabel}s {group.from}-{group.to}
                  </h3>
                  <p>{group.instruction}</p>
                  <div className={groupDivClass}>
                    <p className="reading-pick-hint">{TEXT.readingQuizPickHint}</p>
                    <div className="reading-pick-options">
                      {group.options.map((opt) => {
                        const isTicked = chosen.includes(opt.letter);
                        const atLimit = chosen.length >= maxAllowed;
                        const isDisabled = checked || (!isTicked && atLimit);

                        return (
                          <label key={opt.letter} className="quiz-option-label">
                            <input
                              type="checkbox"
                              value={opt.letter}
                              checked={isTicked}
                              disabled={isDisabled}
                              onChange={(e) => {
                                if (checked) return;
                                let updated: string[];
                                if (e.target.checked) {
                                  if (chosen.length < maxAllowed) {
                                    updated = [...chosen, opt.letter];
                                  } else {
                                    updated = chosen;
                                  }
                                } else {
                                  updated = chosen.filter((l) => l !== opt.letter);
                                }
                                handleAnswerChange(pickKey, updated);
                              }}
                            />
                            <span>
                              {opt.letter}. {opt.text}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {checked && someMark && firstMark && (
                      <div className="quiz-feedback">
                        {groupMarks?.map((m) => (
                          <div key={m.number} className="reading-pick-mark-line">
                            <strong>
                              {TEXT.readingQuizQuestionLabel} {m.number}:
                            </strong>{" "}
                            {m.correct ? (
                              <span className="quiz-mark">
                                {TEXT.readingQuizCorrect}
                              </span>
                            ) : (
                              <>
                                <span className="quiz-mark">
                                  {TEXT.readingQuizWrong}
                                </span>
                              </>
                            )}
                            {renderExplanationBlock(m.number)}
                          </div>
                        ))}
                        <p>
                          {TEXT.readingQuizYourAnswer}:{" "}
                          {firstMark.given ? firstMark.given : TEXT.readingQuizNoAnswer}
                        </p>
                        <p>
                          {TEXT.readingQuizCorrectAnswer}: {firstMark.expected}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            return null;
          })}

          {!checked && (
            <div className="quiz-actions">
              <button
                type="button"
                className="quiz-button quiz-button--primary"
                onClick={handleCheck}
              >
                {TEXT.readingQuizCheck}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
