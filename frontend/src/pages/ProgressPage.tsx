// Shows solved counts for the catalog and each topic for the signed-in user.
import { ArrowRight, CircleAlert, CircleCheck, LoaderCircle, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '../components/EmptyState'
import { Page } from '../components/Page'
import { getProblemProgress } from '../features/problems/api'
import { topicCatalogUrl, topicLabel } from '../features/problems/topics'
import { useProblemData } from '../features/problems/useProblemData'
import './progress.css'

type Props = { accessToken: string | null; onLogin: () => void }

export function ProgressPage({ accessToken, onLogin }: Props) {
  return <Page title="Progress">
    <div className="progress-layout">
      {accessToken
        ? <ProgressContent key={accessToken} accessToken={accessToken} onLogin={onLogin} />
        : <ProgressSignIn onLogin={onLogin} />}
    </div>
  </Page>
}

function ProgressSignIn({ onLogin }: { onLogin: () => void }) {
  return <section className="panel">
    <EmptyState icon={<LockKeyhole size={24} />} title="Sign in to see your progress"
      action={<button className="button primary" type="button" onClick={onLogin}>Sign in</button>} />
  </section>
}

// Handles loading and errors without displaying progress from a prior account.
function ProgressContent({ accessToken, onLogin }: { accessToken: string; onLogin: () => void }) {
  const { state, retry } = useProblemData(getProblemProgress, accessToken)
  if (state.kind === 'sign-in') return <ProgressSignIn onLogin={onLogin} />
  if (state.kind === 'loading') return <section className="panel" aria-busy="true">
    <EmptyState icon={<LoaderCircle size={24} className="loading-icon" />} title="Loading progress…" />
  </section>
  if (state.kind !== 'ready') return <section className="panel" role="alert">
    <EmptyState icon={<CircleAlert size={24} />} title="Could not load progress"
      message={state.kind === 'not-found' ? 'The server has no progress endpoint.' : state.message}
      action={<button className="button secondary" type="button" onClick={retry}>Try again</button>} />
  </section>

  const { solved, total, topics } = state.data
  const orderedTopics = [...topics].sort((a, b) => topicLabel(a.tag).localeCompare(topicLabel(b.tag)))
  return <>
    <section className="panel progress-overview" aria-labelledby="progress-overview-heading">
      <div className="progress-overview-copy">
        <h2 id="progress-overview-heading"><CircleCheck size={20} aria-hidden="true" /> Solved problems</h2>
        <p className="progress-score">{solved}<span> / {total}</span></p>
        <ProgressBar label="Overall progress" solved={solved} total={total} />
      </div>
      <Link className="button primary progress-browse" to="/problems">
        Browse problems <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
    <section aria-labelledby="progress-topics-heading">
      <h2 className="progress-section-heading" id="progress-topics-heading">By topic</h2>
      {orderedTopics.length ? <ul className="progress-topics">
        {orderedTopics.map(topic => {
          const name = topicLabel(topic.tag)
          return <li key={topic.tag}>
            <Link className="panel progress-topic" to={topicCatalogUrl(topic.tag)}>
              <div className="progress-topic-heading">
                <strong>{name}</strong>
                <span>{topic.solved} / {topic.total}<ArrowRight size={15} aria-hidden="true" /></span>
              </div>
              <ProgressBar label={name + ' progress'} solved={topic.solved} total={topic.total} />
            </Link>
          </li>
        })}
      </ul> : <p className="progress-no-topics">No topics yet.</p>}
    </section>
  </>
}

function ProgressBar({ label, solved, total }: { label: string; solved: number; total: number }) {
  return <progress className="progress-bar" aria-label={label}
    aria-valuetext={`${solved} of ${total} solved`} value={solved} max={Math.max(total, 1)} />
}
