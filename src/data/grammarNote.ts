export interface GrammarStructure {
  number: number
  structure: string
  form: string
  meaning: string
  example: string
}

export interface GrammarUsage {
  number: number
  title: string
  lines: string[]
}

export interface GrammarNote {
  unit: number
  topic: string
  structures: GrammarStructure[]
  usage: GrammarUsage[]
  notes: string[]
}

const grammarNoteMap = import.meta.glob(
  ["./generated/unit-*-grammar-note.json"],
  { eager: true, import: "default" }
) as Record<string, GrammarNote>

export function getGrammarNote(unit: number): GrammarNote | undefined {
  const suffix = `/unit-${unit}-grammar-note.json`
  for (const [path, data] of Object.entries(grammarNoteMap)) {
    if (path.endsWith(suffix)) return data
  }
  return undefined
}
