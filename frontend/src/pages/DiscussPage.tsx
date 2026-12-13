import { MessagesSquare } from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { Page } from '../components/Page'

export function DiscussPage() {
  return (
    <Page title="Discuss">
      <section className="panel feed-panel" aria-label="Discussion feed">
        <EmptyState icon={<MessagesSquare size={24} />} title="No discussions yet" />
      </section>
    </Page>
  )
}
