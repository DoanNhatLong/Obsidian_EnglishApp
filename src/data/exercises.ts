export interface ExerciseItem {
  number: number
  sentence: string
  answer: string
}

export interface ExerciseLevel {
  level: number
  instruction: string
  items: ExerciseItem[]
}

export interface Opinion {
  question: string
  agree: string[]
  disagree: string[]
}

export interface ExercisesData {
  unit: number
  levels: ExerciseLevel[]
  opinion?: Opinion
}

const exercisesMap = import.meta.glob(
  "./generated/unit-*-exercises.json",
  { eager: true, import: "default" }
) as Record<string, ExercisesData>

export function getExercises(
  unit: number,
  skill: string
): ExercisesData | undefined {
  const suffix = `unit-${unit}-${skill}-exercises.json`
  for (const [path, data] of Object.entries(exercisesMap)) {
    if (path.endsWith(suffix)) return data
  }
  return undefined
}
