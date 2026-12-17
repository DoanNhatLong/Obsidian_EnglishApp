Here is the review of `scripts/build-data.mjs` function by function.

### Function Reviews

- **`ensureDir`**: Creates the directory recursively if it does not exist using `fs.existsSync` and `fs.mkdirSync`. **OK**
- **`readUtf8`**: Reads and returns a file's content as a UTF-8 string using `fs.readFileSync`. **OK**
- **`cleanCell`**: Removes backticks, asterisks, and underscores, collapses multiple spaces into one, and trims the string. **OK**
- **`parseTable`**: Parses markdown table rows into cleaned cells, filtering out table borders and ensuring exactly 5 non-empty cells per row and the expected row count. **OK**
- **`parseVocabularyNote`**: Parses the unit's vocabulary note by locating headers, parsing key and other word tables, ignoring anything after the "## Notes" section, and validating sequential numbering. **OK**
- **`findUnitFolders`**: Reads the vault directory, filters for subfolders matching "Unit N", sorts them numerically by unit number, and returns them. **OK**
- **`writeJson`**: Serializes data to JSON with 2-space indentation and writes it to the specified file path. **OK**
- **`main`**: Orchestrates the build process by discovering units, parsing each vocabulary note, writing out individual unit JSON files, and generating the `index.json` file. **OK**

---

### Requirement Checks

1. **Only Node built-in modules are imported, and every import is used.** — **PASS**
2. **The vault is only read, never written or deleted.** — **PASS**
3. **The vault path is a single constant at the top.** — **PASS**
4. **The output folder is resolved from the script location, not the current working directory, and is created if missing.** — **PASS**
5. **Only direct subfolders named like "Unit N" are used, sorted by number, and a missing Vocabulary note is skipped with a message.** — **PASS**
6. **The parser ignores the "## Notes" section and anything after it.** — **FAIL** (See bug below)
7. **Table parsing skips the header row and the separator row, trims every cell, and expects exactly 5 cells.** — **PASS**
8. **Markdown marks (backticks, asterisks, underscores) are removed from cells without damaging normal words or Vietnamese text. Trace the cell "`equipment` and `evidence`" and the word "take part in" by hand through the code.** — **PASS** (Tracing: `cleanCell` uses `.replace(/[`*_]/g, "")`, which strips backticks from `` `equipment` and `evidence` `` leaving `equipment and evidence`, and leaves normal text/Vietnamese untouched because no backticks, asterisks, or underscores match.)
9. **Validation: exactly 8 key rows and 12 other rows, "#" values are 1 to 20 in order, no empty cell, and error messages name the unit, table and row.** — **PASS**
10. **All units are parsed before anything is written, so a failure writes no partial output.** — **FAIL** (See bug below)
11. **The JSON shape matches this: unit-N-vocabulary.json has unit, topic, words[] with number, word, type, meaning, example, isKey (true for the first 8 only); index.json has units[] with unit, topic, skills.vocabulary.** — **PASS**
12. **Errors go to stderr and the exit code is 1 on failure.** — **PASS**

---

### Bugs to fix

1. **Requirement 6 Violation (Ignored Notes Section):** 
   In `parseVocabularyNote`, `notesIdx` is found, but `endIdx` is never passed to `parseTable` or used to slice the lines array. As a result, the parser still reads tables even if they are placed after `## Notes`, or fails if the `## Notes` section appears before the tables.
   *Fix:* Slice the lines array up to `endIdx` at the beginning of `parseVocabularyNote`:
   ```js
   const notesIdx = lines.findIndex(l => l.startsWith("## Notes"));
   const activeLines = notesIdx === -1 ? lines : lines.slice(0, notesIdx);
   ```
   And use `activeLines` instead of `lines` throughout `parseVocabularyNote`.

2. **Requirement 10 Violation (Partial Output on Failure):**
   In `main`, `writeJson(outFile, unitData)` is called inside the loop *before* all units are successfully parsed. If Unit 1 parses and writes successfully, but Unit 2 throws a parsing error, Unit 1's JSON file is already written to disk.
   *Units must be fully parsed before any file writing occurs.*
   *Fix:* Collect all successfully parsed unit objects and data in an array during the loop, and only perform file writing (`ensureDir`, `writeJson`) in a second loop after all units have been successfully parsed.
