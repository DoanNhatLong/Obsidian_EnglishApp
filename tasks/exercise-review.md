1. **PASS** (`FillBlankExercise.tsx`: `handleWordSelect`, `handleBlankClick`, `removeWord`). When a user selects word A and clicks a filled blank, `removeWord` removes the word from that blank, returning it to the bank. The selection of word A is unaffected. State and placements update correctly. No state leaves a word shown as used when not in a blank, or in a blank while still selectable.
2. **PASS** (`FillBlankExercise.tsx`: `handleWordSelect`, `handleBlankClick`). Selecting word A then selecting word B correctly replaces the selection with word B (or deselects A if clicked again). Clicking an empty blank places the currently selected word (word B).
3. **FAIL** (`FillBlankExercise.tsx` line 67): `aria-describedby` is missing on the disabled Check button to link the hint paragraph (`{TEXT.checkHint}`). Also, the score announcement via `role="status"` relies on appearance alone unless fully supported, but the primary accessibility gap specified is the lack of linking for the disabled reason (aria-describedby).
   - Exact expression: `<button type="button" className="check-button" onClick={handleCheck} disabled={!isComplete(placements)}>`
4. **PASS / SPEC CHECK** (`FillBlankExercise.tsx` line 18): `useState(() => shuffle(initialWords))` runs once on initial mount because it uses a lazy initializer function. If the `items` prop changes while the component stays mounted (e.g. navigating units via hash), the word order will *not* re-shuffle because `useState` initializers only run on mount. A `key` prop (such as `key={unit}`) is required on `FillBlankExercise` in the parent component (`ExercisesPage`) so it remounts when the unit changes.
5. **PASS** (`fillBlank.ts` lines 13-41): `placeWord`, `removeWord`, and `gradeAnswers` correctly return new arrays without mutating arguments, handle out-of-bounds indices safely, and correctly compare answers.
6. **PASS**. The Vault build script rejects duplicate answers per unit, so a defensive check inside the exercise logic is not needed per the spec.

### Bugs to fix

- **File**: `src/components/FillBlankExercise.tsx`, line 67
  - **Why it is wrong**: The Check button's disabled reason (`checkHint`) is not linked to the button for screen readers using `aria-describedby`.
  - **Fix**: Add `aria-describedby="check-hint"` to the check button and `id="check-hint"` to the hint paragraph.
