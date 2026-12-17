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

## Secrets
- API keys stay in `.env`. Never put them in source files or browser code.
