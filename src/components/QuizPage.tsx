import { useState } from "react";
import { TEXT } from "../data/siteText.ts";
import { getQuizWords } from "../data/quiz.ts";
import { buildQuiz, gradeQuiz, type QuizQuestion } from "../lib/quiz.ts";
import "./QuizPage.css";

interface QuizPageProps {
  unit: number;
}

export default function QuizPage({ unit }: QuizPageProps) {
  const [variant, setVariant] = useState<1 | 2 | 3 | undefined>(undefined);
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    buildQuiz(getQuizWords(unit), Math.random, undefined)
  );
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<boolean>(false);

  if (questions.length === 0) {
    return (
      <main className="page page--quiz">
        <a className="back-link" href="#/">
          {TEXT.backHome}
        </a>
        <h1 className="page-title">{TEXT.quizTitle}</h1>
        <p>{TEXT.quizIntro}</p>
        <p>{TEXT.noContent}</p>
      </main>
    );
  }

  const meaningQs = questions.filter((q) => q.kind === "meaning");
  const typingQs = questions.filter((q) => q.kind === "typing");
  const blankQs = questions.filter((q) => q.kind === "blank");

  const meaningStart = 1;
  const typingStart = meaningStart + meaningQs.length;
  const blankStart = typingStart + typingQs.length;

  const result = checked ? gradeQuiz(questions, answers) : null;

  const handleAnswerChange = (id: string, value: string) => {
    if (checked) return;
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleCheck = () => {
    setChecked(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNewQuiz = () => {
    setQuestions(buildQuiz(getQuizWords(unit), Math.random, variant));
    setAnswers({});
    setChecked(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleVariantSelect = (newVariant: 1 | 2 | 3 | undefined) => {
    setVariant(newVariant);
    setQuestions(buildQuiz(getQuizWords(unit), Math.random, newVariant));
    setAnswers({});
    setChecked(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className="page page--quiz">
      <div className="quiz-layout">
        <div className="quiz-main-column">
          <a className="back-link" href="#/">
            {TEXT.backHome}
          </a>
          <h1 className="page-title">{TEXT.quizTitle}</h1>
          <p>{TEXT.quizIntro}</p>

          {checked && result && (
            <div className="quiz-result" role="status">
              <p className="quiz-result-summary">
                {TEXT.quizScore}: {result.correct} / {result.total}
              </p>
              <ul className="quiz-result-breakdown">
                <li>
                  {TEXT.quizSectionMeaning}: {result.byKind.meaning.correct} /{" "}
                  {result.byKind.meaning.total}
                </li>
                <li>
                  {TEXT.quizSectionTyping}: {result.byKind.typing.correct} /{" "}
                  {result.byKind.typing.total}
                </li>
                <li>
                  {TEXT.quizSectionBlank}: {result.byKind.blank.correct} /{" "}
                  {result.byKind.blank.total}
                </li>
              </ul>
              <button
                type="button"
                className="quiz-button"
                onClick={handleNewQuiz}
              >
                {TEXT.quizNew}
              </button>
            </div>
          )}

          <section className="quiz-section">
            <h2>{TEXT.quizSectionMeaning}</h2>
            <ol start={meaningStart}>
              {meaningQs.map((q) => {
                const isWrong =
                  checked && result?.wrong.some((w) => w.question.id === q.id);
                const isOk = checked && !isWrong;
                const wrongItem = result?.wrong.find((w) => w.question.id === q.id);
                const givenAnswer = wrongItem ? wrongItem.given : undefined;

                let liClass = "quiz-q";
                if (checked) {
                  liClass += isOk ? " quiz-q--ok" : " quiz-q--bad";
                }

                return (
                  <li key={q.id} className={liClass}>
                    <fieldset className="quiz-fieldset">
                      <legend className="quiz-legend">
                        <strong>{q.prompt}</strong>
                      </legend>
                      {q.options.map((opt) => {
                        const isChosen = checked && answers[q.id] === opt;
                        const isRight = checked && opt === q.answer;

                        let labelClass = "quiz-option-label";
                        if (checked) {
                          if (isRight) {
                            labelClass += " quiz-option--right";
                          }
                          if (isChosen) {
                            labelClass += " quiz-option--chosen";
                          }
                        }

                        return (
                          <label key={opt} className={labelClass}>
                            <input
                              type="radio"
                              name={q.id}
                              value={opt}
                              checked={answers[q.id] === opt}
                              disabled={checked}
                              onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            />
                            <span>{opt}</span>
                            {checked && isChosen && (
                              <span className="quiz-option-tag">{TEXT.quizYourAnswer}</span>
                            )}
                            {checked && isRight && !isChosen && (
                              <span className="quiz-option-tag">{TEXT.quizCorrectAnswer}</span>
                            )}
                          </label>
                        );
                      })}
                    </fieldset>
                    {checked && (
                      <div className="quiz-feedback">
                        {isOk ? (
                          <span className="quiz-mark">{TEXT.quizCorrect}</span>
                        ) : (
                          <>
                            <span className="quiz-mark">{TEXT.quizWrong}</span>
                            <p>
                              {TEXT.quizYourAnswer}:{" "}
                              {givenAnswer ? givenAnswer : TEXT.quizNoAnswer}
                            </p>
                            <p>
                              {TEXT.quizCorrectAnswer}: {q.answer}
                            </p>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="quiz-section">
            <h2>{TEXT.quizSectionTyping}</h2>
            <ol start={typingStart}>
              {typingQs.map((q) => {
                const isWrong =
                  checked && result?.wrong.some((w) => w.question.id === q.id);
                const isOk = checked && !isWrong;
                const wrongItem = result?.wrong.find((w) => w.question.id === q.id);
                const givenAnswer = wrongItem ? wrongItem.given : undefined;

                let liClass = "quiz-q";
                if (checked) {
                  liClass += isOk ? " quiz-q--ok" : " quiz-q--bad";
                }

                return (
                  <li key={q.id} className={liClass}>
                    <label className="quiz-typing-label">
                      <span className="quiz-legend">{q.prompt}</span>
                      <input
                        type="text"
                        aria-label={TEXT.quizTypeLabel}
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        disabled={checked}
                        value={answers[q.id] || ""}
                        onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                      />
                    </label>
                    {checked && (
                      <div className="quiz-feedback">
                        {isOk ? (
                          <span className="quiz-mark">{TEXT.quizCorrect}</span>
                        ) : (
                          <>
                            <span className="quiz-mark">{TEXT.quizWrong}</span>
                            <p>
                              {TEXT.quizYourAnswer}:{" "}
                              {givenAnswer ? givenAnswer : TEXT.quizNoAnswer}
                            </p>
                            <p>
                              {TEXT.quizCorrectAnswer}: {q.answer}
                            </p>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="quiz-section">
            <h2>{TEXT.quizSectionBlank}</h2>
            <ol start={blankStart}>
              {blankQs.map((q) => {
                const isWrong =
                  checked && result?.wrong.some((w) => w.question.id === q.id);
                const isOk = checked && !isWrong;
                const wrongItem = result?.wrong.find((w) => w.question.id === q.id);
                const givenAnswer = wrongItem ? wrongItem.given : undefined;

                let liClass = "quiz-q";
                if (checked) {
                  liClass += isOk ? " quiz-q--ok" : " quiz-q--bad";
                }

                return (
                  <li key={q.id} className={liClass}>
                    <fieldset className="quiz-fieldset">
                      <legend className="quiz-legend">{q.prompt}</legend>
                      {q.options.map((opt) => {
                        const isChosen = checked && answers[q.id] === opt;
                        const isRight = checked && opt === q.answer;

                        let labelClass = "quiz-option-label";
                        if (checked) {
                          if (isRight) {
                            labelClass += " quiz-option--right";
                          }
                          if (isChosen) {
                            labelClass += " quiz-option--chosen";
                          }
                        }

                        return (
                          <label key={opt} className={labelClass}>
                            <input
                              type="radio"
                              name={q.id}
                              value={opt}
                              checked={answers[q.id] === opt}
                              disabled={checked}
                              onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            />
                            <span>{opt}</span>
                            {checked && isChosen && (
                              <span className="quiz-option-tag">{TEXT.quizYourAnswer}</span>
                            )}
                            {checked && isRight && !isChosen && (
                              <span className="quiz-option-tag">{TEXT.quizCorrectAnswer}</span>
                            )}
                          </label>
                        );
                      })}
                    </fieldset>
                    {checked && (
                      <div className="quiz-feedback">
                        {isOk ? (
                          <span className="quiz-mark">{TEXT.quizCorrect}</span>
                        ) : (
                          <>
                            <span className="quiz-mark">{TEXT.quizWrong}</span>
                            <p>
                              {TEXT.quizYourAnswer}:{" "}
                              {givenAnswer ? givenAnswer : TEXT.quizNoAnswer}
                            </p>
                            <p>
                              {TEXT.quizCorrectAnswer}: {q.answer}
                            </p>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          {!checked && (
            <div className="quiz-actions">
              <button
                type="button"
                className="quiz-button quiz-button--primary"
                onClick={handleCheck}
              >
                {TEXT.quizCheck}
              </button>
            </div>
          )}
        </div>

        <aside className="quiz-side" aria-label={TEXT.quizTestsTitle}>
          <h2>{TEXT.quizTestsTitle}</h2>
          <p>{TEXT.quizTestsNote}</p>
          <ul className="quiz-tests-list">
            <li>
              <button
                type="button"
                className={`quiz-button quiz-test-card${variant === 1 ? " quiz-test-card--active" : ""}`}
                aria-pressed={variant === 1}
                onClick={() => handleVariantSelect(1)}
              >
                {TEXT.quizTestCard} 1
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`quiz-button quiz-test-card${variant === 2 ? " quiz-test-card--active" : ""}`}
                aria-pressed={variant === 2}
                onClick={() => handleVariantSelect(2)}
              >
                {TEXT.quizTestCard} 2
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`quiz-button quiz-test-card${variant === 3 ? " quiz-test-card--active" : ""}`}
                aria-pressed={variant === 3}
                onClick={() => handleVariantSelect(3)}
              >
                {TEXT.quizTestCard} 3
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`quiz-button quiz-test-card${variant === undefined ? " quiz-test-card--active" : ""}`}
                aria-pressed={variant === undefined}
                onClick={() => handleVariantSelect(undefined)}
              >
                {TEXT.quizRandomCard}
              </button>
            </li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
