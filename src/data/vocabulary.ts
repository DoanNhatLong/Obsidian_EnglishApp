export interface VocabularyWord {
  number: number
  word: string
  type: string
  meaning: string
  example: string
  isKey: boolean
}

export interface VocabularyData {
  unit: number
  topic: string
  words: VocabularyWord[]
}

const vocabMap = import.meta.glob(
  [
    "./generated/unit-*-vocabulary.json",
    "./generated/unit-*-reading.json",
    "./generated/unit-*-writing.json",
  ],
  { eager: true, import: "default" }
) as Record<string, VocabularyData>

export function getVocabulary(
  unit: number,
  skill: string
): VocabularyData | undefined {
  const suffix = `/unit-${unit}-${skill}.json`
  for (const [path, data] of Object.entries(vocabMap)) {
    if (path.endsWith(suffix)) return data
  }
  return undefined
}
