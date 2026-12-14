import { Layers3, SlidersHorizontal, Tag } from 'lucide-react'
import type { ProblemListItem } from './api'
import { DIFFICULTIES, Difficulty } from './Difficulty'
import { topicLabel } from './topics'

type Props = {
  problems: ProblemListItem[]
  selected: string
  onChange: (value: string) => void
  tag: string
  onTagChange: (value: string) => void
}

export function CatalogFilters({ problems, selected, onChange, tag, onTagChange }: Props) {
  const counts = new Map<string, number>()
  const topicCounts = new Map<string, number>()
  for (const { difficulty, tags } of problems) {
    counts.set(difficulty, (counts.get(difficulty) ?? 0) + 1)
    for (const topic of tags) topicCounts.set(topic, (topicCounts.get(topic) ?? 0) + 1)
  }
  const topics = [...topicCounts].sort(([a], [b]) => topicLabel(a).localeCompare(topicLabel(b)))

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
      {(topics.length > 0 || tag) && <label className="catalog-topic-filter">
        <span><Tag size={17} aria-hidden="true" /> Topic</span>
        <select value={tag} onChange={event => onTagChange(event.target.value)}>
          <option value="">All topics</option>
          {tag && !topicCounts.has(tag) && <option value={tag}>{topicLabel(tag)} (0)</option>}
          {topics.map(([topic, count]) =>
            <option key={topic} value={topic}>{topicLabel(topic)} ({count})</option>
          )}
        </select>
      </label>}
    </aside>
  )
}
