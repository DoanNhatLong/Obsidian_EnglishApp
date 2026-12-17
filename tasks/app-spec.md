# App spec

Self-study IELTS site. React 19 + TypeScript + Vite. No router library, no UI library, no extra packages. Imports of local files use the explicit extension (`./App.tsx`, `../data/siteText.ts`). tsconfig has `erasableSyntaxOnly`: do not use enums or parameter properties. `noUnusedLocals` is on: import only what is used.

## Routes (hash based, `window.location.hash`)
| Hash | Page |
|---|---|
| `` or `#/` | Home |
| `#/review`, `#/test` | Placeholder page |
| `#/unit-N` (N from 1 to 8) | Unit page, skill = `vocabulary` |
| `#/unit-N/<skill>` | Unit page. skill is one of `vocabulary`, `reading`, `writing`, `grammar` |
| `#/unit-N/<skill>/exercises` | Exercises page |
| anything else | Not found |

## Data files
`src/data/siteText.ts` exports (all text is plain text, no Markdown marks):
- `SITE_TITLE = "IELTS Self-Study"`
- `SITE_INTRO` one or two sentences saying this is a self-study site built from the user's own notes
- `HOME_HEADING = "Choose a section"`
- `UNITS: { slug: string; title: string }[]` for `unit-1` to `unit-8`, titles `Unit 1` to `Unit 8`
- `OTHER_PAGES: { slug: string; title: string }[]` for `review` ("Review") and `test` ("Test")
- `SKILLS: { slug: string; title: string }[]` for `vocabulary`, `reading`, `writing`, `grammar` (titles Vocabulary, Reading, Writing, Grammar)
- `TEXT` object with these string keys and values:
  backHome "Back to home", backToUnit "Back to unit", homeNav "Sections", unitNav "Unit sections",
  noContent "No content yet.", exercisesLabel "Exercises", exercisesHint "Open the practice page",
  exercisesPlaceholder "Exercises for this section are not ready yet.", otherPlaceholder "This page has no content yet.",
  notFoundTitle "Page not found", notFoundBody "The page you are looking for does not exist.",
  keyWords "Key words", otherWords "Other words", tableScrollLabel "Vocabulary table, scrollable",
  colNumber "#", colWord "Word", colType "Type", colMeaning "Meaning", colExample "Example"

`src/data/vocabulary.ts` exports:
- `interface VocabularyWord { number: number; word: string; type: string; meaning: string; example: string; isKey: boolean }`
- `interface VocabularyData { unit: number; topic: string; words: VocabularyWord[] }`
- `getVocabulary(unit: number): VocabularyData | undefined` reads `src/data/generated/unit-<unit>-vocabulary.json`. Use `import.meta.glob("./generated/unit-*-vocabulary.json", { eager: true, import: "default" })` so a missing file simply gives `undefined`.

## Hook
`src/hooks/useHashRoute.ts` exports:
- `type Route = { page: "home" } | { page: "other"; slug: string } | { page: "unit"; unit: number; skill: string } | { page: "exercises"; unit: number; skill: string } | { page: "notFound" }`
- `parseRoute(hash: string): Route` pure function. Validates the unit against `UNITS`, the skill against `SKILLS` and the other slug against `OTHER_PAGES`. Anything invalid is `notFound`. Trailing slashes are ignored.
- default export `useHashRoute(): Route` that returns `parseRoute(window.location.hash)` and re-renders on the `hashchange` event.

## Components (`src/components/`, one per file, function component, default export)
Every page component returns its own `<main className="page">`. Links are plain `<a href="#/...">`.
- `HomePage`, no props. `h1.page-title` with SITE_TITLE, `p.intro`, `h2` with HOME_HEADING, then `<nav aria-label={TEXT.homeNav}><ul className="card-grid">` with one `<li><a className="card">` per item of UNITS then OTHER_PAGES, linking to `#/<slug>`.
- `UnitPage`, props `{ unit: number; skill: string }`. `a.back-link` to `#/` (TEXT.backHome), `h1.page-title` "Unit N", `<nav aria-label={TEXT.unitNav}><ul className="skill-nav">` with one `<li><a className="skill-link">` per SKILLS item linking to `#/unit-N/<skill>`, and `aria-current="page"` on the active one. Then `<section className="skill-content">`: if skill is `vocabulary` and `getVocabulary(unit)` returns data, render `VocabularyTable` with its words, otherwise `<p>` with TEXT.noContent. Last, `ExercisesCard` for this unit and skill.
- `VocabularyTable`, props `{ words: VocabularyWord[] }`. Two blocks: key words (isKey true) under `h2` TEXT.keyWords and the others under `h2` TEXT.otherWords. Each block is `<div className="table-scroll" tabIndex={0} role="region" aria-label={TEXT.tableScrollLabel}>` containing `<table className="vocab-table">` with a `thead` (columns number, word, type, meaning, example using TEXT.col* texts) and a `tbody`. Use `scope="col"` on header cells and `key={word.number}`.
- `ExercisesCard`, props `{ unit: number; skill: string }`. `<a className="card exercises-card" href="#/unit-N/<skill>/exercises">` with `<span className="card-title">` "<skill title> Exercises" and `<span className="card-hint">` TEXT.exercisesHint. The skill title comes from SKILLS.
- `ExercisesPage`, props `{ unit: number; skill: string }`. `a.back-link` to `#/unit-N/<skill>` (TEXT.backToUnit), `h1.page-title` "Unit N - <skill title> Exercises", `<p>` TEXT.exercisesPlaceholder.
- `PlaceholderPage`, props `{ title: string; body: string }`. `a.back-link` to `#/` (TEXT.backHome), `h1.page-title` with title, `<p>` with body.

`src/App.tsx` (default export `App`): calls `useHashRoute()` and renders: home -> HomePage; other -> PlaceholderPage with the matching OTHER_PAGES title and TEXT.otherPlaceholder; unit -> UnitPage; exercises -> ExercisesPage; notFound -> PlaceholderPage with TEXT.notFoundTitle and TEXT.notFoundBody. Use a `switch` on `route.page`.

## Look (src/index.css)
Mobile first, plain CSS, no framework. System font stack, readable line length (max-width around 60rem, centered, padding 1rem). `.card-grid` is a CSS grid, one column at 360px and `repeat(auto-fill, minmax(10rem, 1fr))` on wider screens. Cards and skill links are clearly clickable blocks with a visible border and a hover state. Every link, and `.table-scroll`, has a visible `:focus-visible` outline. `.skill-link[aria-current="page"]` looks selected. Tables are inside `.table-scroll` with `overflow-x: auto`, so only the table scrolls, never the page. No horizontal page scrolling at 360px width.
