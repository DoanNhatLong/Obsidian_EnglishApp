### Review against Code Rules.md

1. **PASS** — Evidence: `return <p className="round-status" role="status">{TEXT.roundLoading}</p>;` (src/components/Level2Exercise.tsx, line 70)
2. **FAIL** — Evidence: `fetchRound(unit, controller.signal).then((data) => { setRound(data); ... })` lacks a mounted check or active request tracker to completely prevent state updates if an older request finishes after a newer one starts. (src/components/Level2Exercise.tsx, lines 28–38)
3. **PASS** — Evidence: `const reload = () => { setStatus("loading"); setAttempt((a) => a + 1); };` (src/components/Level2Exercise.tsx, lines 23–26)
4. **PASS** — Evidence: `if (usedWords.includes(word)) return; setSelected((prev) => (prev === word ? null : word));` (src/components/Level2Exercise.tsx, lines 42–45)
5. **PASS** — Evidence: `<button type="button" className="reset-button" onClick={reload}>{TEXT.roundRetry}</button>` (src/components/Level2Exercise.tsx, line 78)
6. **PASS** — Evidence: `result={null}` (src/components/Level2Exercise.tsx, line 106)
7. **PASS** — Evidence: `preview: { proxy },` (src/vite.config.ts, line 18)

***

### Real Bugs (Ordered by Severity)

1. **Race condition / Stale request state update**: In `src/components/Level2Exercise.tsx`, the `useEffect` fetch handler updates state directly upon resolution without checking if the request was aborted or if a newer `attempt` / `unit` change has superseded it, which can cause out-of-order responses to overwrite state.
