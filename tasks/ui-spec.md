# UI redesign spec (dark theme)

Extends `tasks/app-spec.md`. Routes, props, export names and behaviour stay exactly the same. Only markup classes and styling change. Plain text only, no new libraries.

Goal: a dark, colourful theme where the Home page, the Unit (study) page and the Exercises (practice) page each look clearly different, so a user knows which page they are on at a glance. Text colours must keep a contrast ratio of at least 4.5:1 against the surface they sit on.

## Page identity
| Page | Root element | Mood | Full-screen background |
|---|---|---|---|
| Home | `<main className="page page--home">` | welcoming, big hero banner, colourful cards | dark navy with a soft indigo glow |
| Unit | `<main className="page page--unit" data-skill={skill}>` | calm, focused reading | neutral dark slate |
| Exercises | `<main className="page page--exercises" data-skill={skill}>` | warm, energetic practice | warm dark brown with amber accents |
| Placeholder and not found | `<main className="page page--other">` | quiet | neutral dark slate |

The full-screen background is set in CSS with `body:has(.page--home)`, `body:has(.page--unit)`, `body:has(.page--exercises)`, `body:has(.page--other)` (and a default on `body`). `.page` itself stays a centered column (`max-width: 60rem`, padding `1rem`).

## Palette (use these exact values as CSS custom properties on `:root`)
- `--bg-home #0b1020`, `--bg-unit #0f1220`, `--bg-practice #1a1109`
- `--surface #181c2f`, `--surface-2 #222742`, `--border #343a5c`
- `--text #e8eaf6`, `--muted #a9b0d0`
- Hero gradient: from `#4338ca` to `#0f766e`, text on it is white `#ffffff`
- Unit card accents, in order for units 1 to 8: `#818cf8`, `#38bdf8`, `#34d399`, `#a3e635`, `#fbbf24`, `#fb923c`, `#f472b6`, `#c084fc`
- Review and Test cards accent: `#f87171` and `#2dd4bf`
- Skill accents: vocabulary `#60a5fa`, reading `#4ade80`, writing `#fb923c`, grammar `#c084fc`
- Practice accent `#f59e0b`, practice surface `#2a1b0c`, practice text `#fde9c8`
- Focus outline: `3px solid #fde047` with `outline-offset: 3px` on every link and on `.table-scroll`

## Markup (class names are the contract between components and CSS)
**HomePage**
- `<header className="hero">` containing `<p className="hero-badge">` (TEXT.homeBadge), `<h1 className="page-title">` (SITE_TITLE), `<p className="intro">` (SITE_INTRO).
- `<h2 className="section-heading">` with HOME_HEADING.
- Same `nav` and `ul.card-grid` as before. Each unit link is `<a className="card card--unit">`, each OTHER_PAGES link is `<a className="card card--other">`. Inside every card: `<span className="card-title">` with the title.
- CSS colours unit cards with `.card--unit:nth-child(n)` using the eight unit accents (a coloured top border and a coloured title). `.card--other` uses a dashed border; Review uses the first other accent and Test the second (use `.card--other:nth-child(9)` and `.card--other:nth-child(10)`, or the equivalent).

**UnitPage**
- `<header className="study-bar">` containing the back link (`a.back-link`, TEXT.backHome) and `<span className="chip">` (TEXT.studyChip).
- `<h1 className="page-title">Unit N</h1>`.
- Skill nav as before, but every `a.skill-link` also gets `data-skill={s.slug}`. The active one keeps `aria-current="page"` and is filled with its skill accent colour (dark text on the accent fill, contrast at least 4.5:1).
- `<section className="skill-content">` as before. The content card uses `--surface` with a left border in the active skill accent (use `.page--unit[data-skill="reading"] .skill-content` style selectors).
- ExercisesCard stays last.

**VocabularyTable**
- `Block` takes an extra prop `variant: "key" | "other"` and renders `<section className={"vocab-block vocab-block--" + variant}>` around the heading and the scroll container. Key words get an accent (left border and a brighter heading colour), other words are calmer.

**ExercisesPage**
- `<header className="practice-banner">` containing the back link (`a.back-link`, TEXT.backToUnit), `<span className="chip chip--practice">` (TEXT.practiceChip) and `<h1 className="page-title">` ("Unit N - <skill title> Exercises").
- Below it `<div className="practice-placeholder"><p>` with TEXT.exercisesPlaceholder. The placeholder has a dashed amber border and the warm surface colour.

**PlaceholderPage**
- Root is `<main className="page page--other">`; the rest is unchanged.

**ExercisesCard** is not edited. Style `.exercises-card` in CSS: amber accent border, warm surface, bright title, arrow-like feel with a hover lift (`transform: translateY(-2px)`).

## Layout and accessibility rules
- Mobile first. At 360px width there must be no horizontal page scrolling. `.card-grid` is one column at 360px and `repeat(auto-fill, minmax(10rem, 1fr))` from 30rem up.
- Never put `overflow-x: hidden` on `.table-scroll` or on `body`. Only `.table-scroll` scrolls horizontally (`overflow-x: auto`).
- Every `a`, and `.table-scroll`, shows the focus outline above on `:focus-visible`.
- Hover and transitions must be subtle (under 0.2s). Wrap transitions and transforms in `@media (prefers-reduced-motion: no-preference)`.
- Plain CSS in `src/index.css`, no frameworks, under 330 lines.
