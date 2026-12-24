export interface WritingDraft {
  topic: number
  text: string
  savedAt: number
}

/** Key used to store a draft for a given unit */
function storageKey(unit: number): string {
  return `english-app:writing-live:${unit}`
}

/** Safely checks whether the current environment provides usable localStorage */
function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage !== null
  } catch {
    return false
  }
}

/** Validates that an object conforms to the WritingDraft shape */
function isValidDraft(obj: unknown): obj is WritingDraft {
  if (
    typeof obj !== "object" ||
    obj === null ||
    Array.isArray(obj)
  )
    return false

  const draft = obj as Partial<WritingDraft>
  return (
    typeof draft.topic === "number" &&
    typeof draft.text === "string" &&
    typeof draft.savedAt === "number"
  )
}

/**
 * Loads a saved draft for the given unit.
 * Returns `null` when no draft is stored, when the stored JSON is malformed,
 * when the data does not match the expected shape, or when localStorage is
 * unavailable. Never throws.
 */
export function loadDraft(unit: number): WritingDraft | null {
  if (!hasLocalStorage()) return null

  try {
    const raw = localStorage.getItem(storageKey(unit))
    if (raw === null) return null

    const parsed = JSON.parse(raw)
    if (isValidDraft(parsed)) return parsed

    return null
  } catch {
    return null
  }
}

/**
 * Saves a draft for the given unit.
 * Returns `true` on success, `false` when storage is unavailable or an error
 * occurs (e.g., quota exceeded). Never throws.
 */
export function saveDraft(unit: number, draft: WritingDraft): boolean {
  if (!hasLocalStorage()) return false

  try {
    const json = JSON.stringify(draft)
    localStorage.setItem(storageKey(unit), json)
    return true
  } catch {
    return false
  }
}
