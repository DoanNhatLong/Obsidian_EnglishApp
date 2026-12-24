export interface WritingTopic {
  number: number
  text: string
}

export interface WritingTopics {
  unit: number
  topics: WritingTopic[]
}

const topicsMap = import.meta.glob(
  ["./generated/unit-*-writing-topics.json"],
  { eager: true, import: "default" }
) as Record<string, WritingTopics>

export function getWritingTopics(unit: number): WritingTopics | undefined {
  const suffix = `/unit-${unit}-writing-topics.json`
  for (const [path, data] of Object.entries(topicsMap)) {
    if (path.endsWith(suffix)) return data
  }
  return undefined
}
