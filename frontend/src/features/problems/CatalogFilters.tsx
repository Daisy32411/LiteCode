import { Layers3, SlidersHorizontal } from 'lucide-react'
import type { ProblemListItem } from './api'
import { DIFFICULTIES, Difficulty } from './Difficulty'

type Props = {
  problems: ProblemListItem[]
  selected: string
  onChange: (value: string) => void
}

export function CatalogFilters({ problems, selected, onChange }: Props) {
  const counts = new Map<string, number>()
  for (const { difficulty } of problems) {
    counts.set(difficulty, (counts.get(difficulty) ?? 0) + 1)
  }

  return (
    <aside className="panel filter-panel">
      <fieldset>
        <legend><SlidersHorizontal size={19} aria-hidden="true" /> Difficulty</legend>
        <div className="filter-options">
          <label>
            <input type="radio" name="difficulty" checked={selected === ''} onChange={() => onChange('')} />
            <span className="filter-option"><Layers3 size={16} aria-hidden="true" /><span>All problems</span><strong>{problems.length}</strong></span>
          </label>
          {DIFFICULTIES.map(({ value }) => (
            <label key={value}>
              <input type="radio" name="difficulty" checked={selected === value} onChange={() => onChange(value)} />
              <span className="filter-option"><Difficulty value={value} /><strong>{counts.get(value) ?? 0}</strong></span>
            </label>
          ))}
        </div>
      </fieldset>
    </aside>
  )
}
