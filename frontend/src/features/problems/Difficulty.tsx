export const DIFFICULTIES = [
  { value: 'EASY', label: 'Easy', tone: 'easy' },
  { value: 'MEDIUM', label: 'Medium', tone: 'medium' },
  { value: 'HARD', label: 'Hard', tone: 'hard' },
] as const

export function Difficulty({ value }: { value: string }) {
  const difficulty = DIFFICULTIES.find(item => item.value === value)
  return <span className={'difficulty ' + (difficulty?.tone ?? 'unknown')}>
    <span className="difficulty-dot" aria-hidden="true" />
    {difficulty?.label ?? value}
  </span>
}
