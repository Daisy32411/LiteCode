// Links a problem's topics to the corresponding catalog view.
import { Link } from 'react-router'
import { topicCatalogUrl, topicLabel } from './topics'

export function ProblemTopics({ tags, selectedTag }: { tags: string[]; selectedTag?: string }) {
  if (tags.length === 0) return null

  return <ul className="problem-topics" aria-label="Topics">
    {tags.map(tag => <li key={tag}>
      <Link to={topicCatalogUrl(tag)} className="topic-chip" aria-current={tag === selectedTag ? 'true' : undefined}>
        {topicLabel(tag)}
      </Link>
    </li>)}
  </ul>
}
