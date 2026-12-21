# English App

Self-study app for IELTS English. It reads the user's notes in `D:\0 CS\English` (one folder per Unit, such as `Unit 2\Unit 2 - Vocabulary.md`) and builds practice from them. API keys live in `.env` here, which is git-ignored: never commit it or send it to any AI. Before any code task, read `D:\0 CS\English\docs\Context.md` and the docs for the part you work on: frontend `docs/Code Rules.md` + `docs/AI Workflow.md`; backend `docs/Code Rules - BE.md` + `docs/AI Workflow - BE.md`; database `docs/DB Workflow.md`. Each part has its own log.

- Communicate with the user in Vietnamese.
- Claude does not write the app code. For frontend (`src/`) and backend (`server/`) Claude delegates it to Groq, OpenRouter and Gemini, then checks the result.
- All database work (`init.sql`, `docker-compose.yml`, the `english_mysql` container) is done by Claude itself. Never call an agent or AI for it, and never send DB content or passwords to one.
- Write tests only when the user asks for them. By default a backend task delivers the API only (no test files); still check it by building and calling it.
- All display and UI is built with React (see `docs/Code Rules.md`).
- Never change the notes in `D:\0 CS\English` from a code task. The app only reads them.
- Before a task likely to use more than ~10,000 tokens, tell the user what will be done, the estimate and a cheaper option, then wait for agreement.
- Commit or push only when the user asks.
