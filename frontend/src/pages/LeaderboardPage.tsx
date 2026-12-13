import { Trophy } from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { Page } from '../components/Page'

export function LeaderboardPage() {
  return (
    <Page title="Leaderboard">
      <section className="panel" aria-label="User rankings">
        <div className="column-head ranking-columns" aria-hidden="true">
          <span>Rank</span><span>Participant</span><span>Solved</span>
        </div>
        <EmptyState icon={<Trophy size={24} />} title="No ranked participants yet" />
      </section>
    </Page>
  )
}
