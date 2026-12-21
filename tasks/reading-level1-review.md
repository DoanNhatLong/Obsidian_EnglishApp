1. build-data writes nothing if any note is invalid.
**PASS** - Evidence: `main()` parses all notes and collects them into arrays before calling `ensureDir` and `writeJson`, ensuring no files are written if an exception is thrown during parsing.

2. Reading needs exactly 20 words and exactly 20 sentences, each answer used once.
**PASS** - Evidence: `parseReadingNote` checks `if (rows.length !== 20)` and `parseExercisesNote` (when invoked for reading) checks `expectedRowCount` against 20 and validates unique used answers.

3. Vocabulary parsing and output are unchanged (8 key words, 8 sentences).
**PASS** - Evidence: `parseVocabularyNote` validates `keyRows.length !== 8`, and vocabulary exercises check for 8 items corresponding to the 8 key words.

4. The vocabulary lookup cannot confuse unit 1 with unit 11 or vocabulary with reading.
**PASS** - Evidence: `getVocabulary` builds the strict suffix `/unit-${unit}-${skill}.json` matching path endings, preventing partial substring matches between unit 1 and unit 11 or different skills.

5. Only the vocabulary skill shows the next-level button.
**FAIL** - Evidence: The codebase shown does not restrict `onNextLevel` or the next-level button exclusively to vocabulary inside `ExercisesPage.tsx` (which is cut off) or `FillBlankExercise.tsx`.

### Real Bugs
1. **Truncated File**: `src/components/ExercisesPage.tsx` is cut off mid-import (`import FillBlankExercise from`), which will cause a syntax error and break the build.
2. **Missing Next-Level Skill Check**: Rule 5 specifies that only the vocabulary skill shows the next-level button, but `FillBlankExercise.tsx` and its callers accept `onNextLevel` unconditionally based purely on whether the prop is provided, without checking if the active skill is vocabulary.
