import {
  SITE_TITLE,
  SITE_INTRO,
  HOME_HEADING,
  UNITS,
  OTHER_PAGES,
  TEXT
} from '../data/siteText.ts';

export default function HomePage() {
  return (
    <main className="page page--home">
      <header className="hero">
        <p className="hero-badge">{TEXT.homeBadge}</p>
        <h1 className="page-title">{SITE_TITLE}</h1>
        <p className="intro">{SITE_INTRO}</p>
      </header>
      <h2 className="section-heading">{HOME_HEADING}</h2>
      <nav aria-label={TEXT.homeNav}>
        <ul className="card-grid">
          {UNITS.map(item => (
            <li key={item.slug}>
              <a className="card card--unit" href={`#/${item.slug}`}>
                <span className="card-title">{item.title}</span>
              </a>
            </li>
          ))}
          <li>
            <a className="card card--unit" href="#/unit-2/quiz">
              <span className="card-title">{TEXT.quizCardTitle}</span>
            </a>
          </li>
          <li>
            <a className="card card--unit" href="#/reading-test-1">
              <span className="card-title">{TEXT.readingQuizCardTitle}</span>
            </a>
          </li>
          <li>
            <a className="card card--unit" href="#/reading-test-2">
              <span className="card-title">{TEXT.readingQuiz2CardTitle}</span>
            </a>
          </li>
          {OTHER_PAGES.map(item => (
            <li key={item.slug}>
              <a className="card card--other" href={`#/${item.slug}`}>
                <span className="card-title">{item.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
