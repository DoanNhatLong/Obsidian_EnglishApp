import {
  SITE_TITLE,
  SITE_INTRO,
  HOME_HEADING,
  UNITS,
  OTHER_PAGES,
  TEXT
} from '../data/siteText.ts';

export default function HomePage() {
  const items = [...UNITS, ...OTHER_PAGES];

  return (
    <main className="page">
      <h1 className="page-title">{SITE_TITLE}</h1>
      <p className="intro">{SITE_INTRO}</p>
      <h2>{HOME_HEADING}</h2>
      <nav aria-label={TEXT.homeNav}>
        <ul className="card-grid">
          {items.map(item => (
            <li key={item.slug}>
              <a className="card" href={`#/${item.slug}`}>
                {item.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
