import { Newspaper } from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { Page } from '../components/Page'

export function HomePage() {
  return (
    <Page title="News">
      <section className="panel feed-panel" aria-label="News feed">
        <EmptyState icon={<Newspaper size={24} />} title="No news yet" />
      </section>
    </Page>
  )
}
