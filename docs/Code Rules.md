# Code Rules

Sent to every AI that writes or reviews code in this project. One rule per line.

## Stack
- React + TypeScript + Vite. No plain HTML pages.
- All display and UI is built with React components.
- No extra libraries unless the task asks for them.

## Language
- Code, comments, UI text and file names are in English.

## React
- One component per file in `src/components/`, function components with a default export.
- Page text lives in data files, not inside components.
- Text in data files is plain text: no Markdown marks, asterisks, backticks or code fences.
- Import only what is used. Unused imports break the build.
- When rewriting a file, keep every import that is still needed.

## Interface
- Works at 360px width without horizontal page scrolling.
- Every control has a label and a visible keyboard focus.

## Minimal code
- Write the smallest change that fully does what the task asks. No extra features, options or abstractions.
- Before adding code, check whether it is needed, whether the project already has it, and whether the standard library or the platform already does it.
- Never add a dependency to save a few lines.
- Deleting code beats adding code.
- Never cut validation, error handling that prevents data loss, security or accessibility to save lines.
- Non-trivial logic (a parser, routing, a loop with branches) must be easy to check: add one small assert-based check or a command that runs it.
- When fixing a bug, find every place that calls the changed code and fix the cause once in the shared code.
- Do not add notes, summaries or comments about what you skipped. Output only the requested code.

## Secrets
- API keys stay in `.env`. Never put them in source files or browser code.
