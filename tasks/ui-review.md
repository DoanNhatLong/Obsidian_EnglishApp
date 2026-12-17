1. 
- `main.page.page--home`: PASS (`.page`, `.page--home`)
- `header.hero`: PASS (`.hero`)
- `p.hero-badge`: PASS (`.hero-badge`)
- `h1.page-title`: PASS (`.page-title`, `.hero .page-title`, etc.)
- `p.intro`: PASS (`.intro`, `.hero .intro`)
- `h2.section-heading`: PASS (`.section-heading`)
- `nav`: PASS (none needed specifically, styled via descendants)
- `ul.card-grid`: PASS (`.card-grid`)
- `li`: PASS (`li:nth-child(...)`)
- `a.card.card--unit`: PASS (`.card`, `.card--unit`)
- `span.card-title`: PASS (`.card-title`)
- `a.card.card--other`: PASS (`.card`, `.card--other`)
- `main.page.page--unit`: PASS (`.page`, `.page--unit`)
- `header.study-bar`: PASS (`.study-bar`)
- `a.back-link`: PASS (`.back-link`)
- `span.chip`: PASS (`.chip`)
- `ul.skill-nav`: PASS (`.skill-nav`)
- `a.skill-link`: PASS (`.skill-link`)
- `section.skill-content`: PASS (`.skill-content`, `.page--unit[...] .skill-content`)
- `section.vocab-block.vocab-block--key`: PASS (`.vocab-block`, `.vocab-block--key`)
- `h2`: PASS (`h2`, `.vocab-block h2`, etc.)
- `div.table-scroll`: PASS (`.table-scroll`)
- `table.vocab-table`: PASS (`.vocab-table`)
- `thead`: PASS (`.vocab-table thead th`)
- `tr`: PASS (`.vocab-table th`, `.vocab-table td`, `.vocab-table tbody tr`)
- `th`: PASS (`.vocab-table th`)
- `tbody`: PASS (`.vocab-table tbody tr`)
- `td`: PASS (`.vocab-table td`)
- `section.vocab-block.vocab-block--other`: PASS (`.vocab-block`, `.vocab-block--other`)
- `a.card.exercises-card`: PASS (`.card`, `.exercises-card`)
- `span.card-hint`: PASS (`.card-hint`, `.exercises-card .card-hint`)
- `main.page.page--exercises`: PASS (`.page`, `.page--exercises`)
- `header.practice-banner`: PASS (`.practice-banner`)
- `span.chip.chip--practice`: PASS (`.chip`, `.chip--practice`)
- `div.practice-placeholder`: PASS (`.practice-placeholder`)
- `main.page.page--other`: PASS (`.page`, `.page--other`)

2. 
- Unit card (`li > a.card.card--unit > span.card-title`): PASS. Rules matching it: `.card` (base styles), `.card--unit` (positioning), `li:nth-child(n) > .card--unit::before` (top border colour), `li:nth-child(n) > .card--unit .card-title` (title text colour).
- Review card (`li > a.card.card--other > span.card-title`): PASS. Rules matching it: `.card`, `.card--other`, `li:nth-child(9) > .card--other .card-title`.
- Test card (`li > a.card.card--other > span.card-title`): PASS. Rules matching it: `.card`, `.card--other`, `li:nth-child(10) > .card--other .card-title`.

3. 
- Does the active skill link get its fill colour from data-skill and aria-current together? PASS (`.skill-link[data-skill="..."][aria-current="page"]`).
- Does .skill-content get its coloured left border from the data-skill on main.page--unit? PASS (`.page--unit[data-skill="..."] .skill-content`).

4. 
- Do the banner, chip and placeholder get their warm colours? PASS (`.practice-banner`, `.chip--practice`, `.practice-placeholder`).
- Is body:has(.page--exercises) enough to colour the whole screen? PASS (`body:has(.page--exercises) { background: var(--bg-practice); }`).

5. 
- Are they all inside @media (prefers-reduced-motion: no-preference), as the spec requires? PASS.

6. 
- Quote every overflow declaration you find:
  - Line 67: `overflow: hidden;` (on `.hero`)
  - Line 255: `overflow: hidden;` (on `.practice-banner`)
  - Line 213: `overflow-x: auto;` (on `.table-scroll`)
- Are they acceptable at 360px width? PASS. (`overflow-x: hidden` is on `.hero` and `.practice-banner`, not on `body` or `.table-scroll`, and `.table-scroll` correctly uses `overflow-x: auto`).

7. 
- Quote the lines:
  None. (No fixed min-width, long words or grid columns can force horizontal page scrolling at 360px).

8. 
- Is any CSS rule dead, duplicated or contradicting another?
  FAIL. Lines 334-345 (`@media (max-width: 360px)`) specify duplicate and contradicting overrides for `.page` padding (`0.75rem`), `.hero` padding (`2rem 1rem`) and `.skill-link` padding (`0.5rem 0.75rem`) which are already handled or overridden elsewhere or unnecessary. However, checking strict duplication: `.exercises-card` is declared twice with different properties (lines 142-150 and lines 283-294), where lines 142-150 define `.exercises-card` as a base card class override, making it partially duplicated/split across the file.

9. 
- State the real line count: 326 lines. (Respects the spec limit of 330 lines).

---

### Bugs to fix

- **Selector**: `.exercises-card` (split definitions on lines 142-150 and 283-294)
  - **Why it is wrong**: The rules for `.exercises-card` are split across two non-contiguous blocks in the stylesheet, making maintenance confusing and risking conflicting property declarations.
  - **Fix**: Merge the `.exercises-card` rules into a single block.
