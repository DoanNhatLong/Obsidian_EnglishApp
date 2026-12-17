# English App

Self-study app for IELTS English. It reads the user's notes in `D:\0 CS\English` (one folder per Unit, such as `Unit 2\Unit 2 - Vocabulary.md`) and builds practice from them. API keys live in `.env` here, which is git-ignored: never commit it or send it to any AI. Before any code task, read `docs/Code Rules.md`, `docs/AI Workflow.md` and `D:\0 CS\English\docs\Context.md`.

- Communicate with the user in Vietnamese.
- Claude does not write the app code. Claude delegates it to Groq, OpenRouter and Gemini, then checks the result.
- All display and UI is built with React (see `docs/Code Rules.md`).
- Never change the notes in `D:\0 CS\English` from a code task. The app only reads them.
- Before a task likely to use more than ~10,000 tokens, tell the user what will be done, the estimate and a cheaper option, then wait for agreement.
- Commit or push only when the user asks.
