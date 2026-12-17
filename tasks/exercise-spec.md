# Exercise spec: Level 1 fill-in-the-blank (Unit 2 Vocabulary)

Extends `tasks/app-spec.md` and `tasks/ui-spec.md`. React 19 + TypeScript + Vite, no new libraries. Imports of local files use the explicit extension. `erasableSyntaxOnly` and `noUnusedLocals` are on. Plain text only in data and UI text. Never add notes or summaries about what you skipped.

## What the user sees
On the Exercises page of a skill that has exercise data: a "Level 1" heading, an instruction line, a word bank of 8 cards, and 8 sentences, each with one blank. The user clicks a word card (it highlights), then clicks a blank to put it there. A word that is placed is struck through in the bank and cannot be chosen again. Clicking a filled blank removes the word (undo): it returns to the bank and the strike-through goes away. A "Reset" button clears everything. A "Check" button is enabled only when every blank is filled. After Check, every sentence shows Correct or Wrong (with text, not only colour), a score such as "Score: 6/8" appears, and a wrong sentence also shows the correct answer. Changing any blank after a Check hides the results again. Only Level 1 is shown. No state is saved between visits.

## Vault note format (read by scripts/build-data.mjs)
File `Unit N - Vocabulary Exercises.md` inside the folder `Unit N`:
- Line 1 `# Unit N - Vocabulary Exercises`, then an optional `Topic:` line (ignored).
- A section `## Level 1`. The first non-empty line after the heading that does not start with `|` is the instruction text.
- Then a Markdown table with columns `#`, `Sentence`, `Answer`, header row and separator row first. There must be exactly 8 rows, numbered 1 to 8 in order.
- Each Sentence has exactly one `___` (three underscores). Each Answer must equal one of the 8 key words of the same unit's Vocabulary note, and no key word may be used twice.
- Other `## Level N` sections (N above 1) are ignored for now. The `## Notes` section is ignored.
- Sentence cells keep underscores: remove only backticks and asterisks from them and collapse spaces. Never strip underscores from the Sentence cell.
- If an exercises note exists for a unit that has no Vocabulary note, that is an error. If no exercises note exists, the unit simply has no exercises.

## Generated JSON: `src/data/generated/unit-N-vocabulary-exercises.json`
```json
{
  "unit": 2,
  "levels": [
    {
      "level": 1,
      "instruction": "Fill in each blank with one of the key words.",
      "items": [ { "number": 1, "sentence": "Many students want to ___ swimming as a new hobby.", "answer": "take up" } ]
    }
  ]
}
```
2-space indentation. `items` has 8 entries in note order.

## Data loader `src/data/exercises.ts`
- `export interface ExerciseItem { number: number; sentence: string; answer: string }`
- `export interface ExerciseLevel { level: number; instruction: string; items: ExerciseItem[] }`
- `export interface ExercisesData { unit: number; levels: ExerciseLevel[] }`
- `export function getExercises(unit: number, skill: string): ExercisesData | undefined` reads `./generated/unit-<unit>-<skill>-exercises.json` using `import.meta.glob("./generated/unit-*-exercises.json", { eager: true, import: "default" })`. A missing file gives `undefined`.

## Logic `src/lib/fillBlank.ts` (pure functions, no React, no window)
- `import type { ExerciseItem } from "../data/exercises.ts"`
- `export type Placements = (string | null)[]` (one entry per sentence, the word placed in that blank or null)
- `shuffle<T>(items: T[]): T[]` returns a new array with the same elements in random order (Fisher-Yates).
- `placeWord(placements: Placements, index: number, word: string): Placements` returns a new array with `word` at `index`. It returns the same placements unchanged if the index is out of range, that blank is already filled, or the word is already placed somewhere.
- `removeWord(placements: Placements, index: number): Placements` returns a new array with `null` at `index`.
- `isComplete(placements: Placements): boolean` true when no entry is null and the array is not empty.
- `gradeAnswers(items: ExerciseItem[], placements: Placements): { results: ("correct" | "wrong")[]; score: number }` compares each placed word to `items[i].answer` after trimming and lower-casing both.

## Components (`src/components/`, one per file, default export)
- `WordBank` props `{ words: string[]; usedWords: string[]; selected: string | null; onSelect: (word: string) => void }`. `<section className="word-bank">` with `<h3>` (TEXT.wordBankHeading) and `<ul>` of `<li>` containing `<button type="button" className="word-card">`. A used word gets class `is-used` and `disabled`; the selected word gets class `is-selected` and `aria-pressed="true"`.
- `SentenceCard` props `{ number: number; sentence: string; placed: string | null; result: "correct" | "wrong" | null; answer: string; onBlankClick: () => void }`. `<li className="sentence-card">` plus `is-correct` or `is-wrong` when there is a result. It shows the number, then the text before the `___`, a `<button type="button" className="blank">` (class `is-filled` when `placed` is set; its text is the placed word, or an empty marker when not; `aria-label` like "Blank 3" plus the placed word when filled), then the text after. When the result is wrong it also shows `<p className="answer-note">` with TEXT.answerLabel and the answer. The result text (TEXT.correctLabel or TEXT.wrongLabel) is shown in a `<span className="result-label">`.
- `FillBlankExercise` props `{ instruction: string; items: ExerciseItem[] }`. Holds state: shuffled words (made once with `useState` initializer from `shuffle(items.map(i => i.answer))`), `placements`, `selected`, `checked`. Renders `<div className="exercise">` with `<p className="exercise-instruction">`, the WordBank, `<h3>` (TEXT.sentencesHeading), `<ol className="sentence-list">` of SentenceCard, then `<div className="exercise-actions">` with a Check button (`disabled` until `isComplete`, plus a short hint paragraph TEXT.checkHint while disabled) and a Reset button, and after checking `<p className="score" role="status">` with TEXT.scoreLabel and `score/items.length`. Click rules: clicking an unused word selects it (clicking the selected word again deselects it). Clicking an empty blank with a selected word places it and clears the selection. Clicking a filled blank removes its word. Any change to placements sets `checked` to false. Reset clears placements, selection and checked but keeps the word order. Imports `./FillBlankExercise.css`.
- `ExercisesPage` (existing, props `{ unit: number; skill: string }`) keeps its banner and back link. If `getExercises(unit, skill)` returns data with a level 1, it renders below the banner `<h2 className="level-title">` (TEXT.levelTitle) and `FillBlankExercise` with that level's instruction and items. Otherwise it renders the existing placeholder block unchanged.

## Text (TEXT keys already added to src/data/siteText.ts)
levelTitle "Level 1", wordBankHeading "Word bank", sentencesHeading "Sentences", checkButton "Check", resetButton "Reset", checkHint "Place every word to check your answers.", scoreLabel "Score", correctLabel "Correct", wrongLabel "Wrong", answerLabel "Answer", blankLabel "Blank", emptyBlank "Choose a word".

## Style `src/components/FillBlankExercise.css`
Plain CSS using the custom properties from `src/index.css` (`--practice-accent`, `--practice-surface`, `--practice-text`, `--surface`, `--border`, `--text`, `--muted`, `--focus`). Warm practice look on the dark theme. Word cards: large tap targets (min-height 2.75rem), a clear selected state (accent background with dark text `#1a1109`), a used state with `text-decoration: line-through` and reduced opacity but readable text (contrast at least 4.5:1). Blanks: dashed amber border when empty, solid when filled. Correct sentences: green accent `#4ade80`, wrong: red `#f87171`, always paired with the text label. Every button shows `:focus-visible` with `outline: 3px solid var(--focus)` and `outline-offset: 3px`. At 360px width there must be no horizontal page scroll: the word bank wraps (`flex-wrap`), sentences wrap. No `overflow-x: hidden`. Transitions and transforms only inside `@media (prefers-reduced-motion: no-preference)`. Under 140 lines.
