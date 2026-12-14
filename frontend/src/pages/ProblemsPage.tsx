import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { CircleAlert, CircleCheck, ListTodo, LoaderCircle, LockKeyhole, Search, SearchX, X } from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { Page } from '../components/Page'
import { listProblems } from '../features/problems/api'
import { CatalogFilters } from '../features/problems/CatalogFilters'
import { ProblemsTable } from '../features/problems/ProblemsTable'
import { useProblemData } from '../features/problems/useProblemData'
import '../features/problems/problems.css'

type Props = {
  accessToken: string | null
  onLogin: () => void
}

export function ProblemsPage({ accessToken, onLogin }: Props) {
  const { state, retry } = useProblemData(listProblems, accessToken)
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [solvedOnly, setSolvedOnly] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const tag = searchParams.get('tag') ?? ''

  const problems = state.kind === 'ready' ? state.data : []
  const solvedCount = problems.filter(problem => problem.solved).length
  const search = query.trim().toLowerCase()
  const visible = problems.filter(problem =>
    (!solvedOnly || problem.solved) &&
    (!difficulty || problem.difficulty === difficulty) &&
    (!tag || problem.tags.includes(tag)) &&
    (problem.title.toLowerCase().includes(search) || String(problem.id) === search),
  )

  // Keeps the topic selection in the URL for links, refresh and browser history.
  function changeTag(value: string) {
    const params = new URLSearchParams(searchParams)
    if (value) params.set('tag', value)
    else params.delete('tag')
    setSearchParams(params)
  }

  // Restores the full catalog after an empty filter result.
  function resetFilters() {
    setQuery('')
    setDifficulty('')
    setSolvedOnly(false)
    if (tag) changeTag('')
  }

  return (
    <Page title="Problems">
      <div className="catalog-layout">
        {state.kind === 'ready' && <CatalogFilters problems={problems} selected={difficulty}
          onChange={setDifficulty} tag={tag} onTagChange={changeTag} />}
        <section className="panel catalog-panel" aria-label="Problem catalog" aria-busy={state.kind === 'loading'}>
          <div className="catalog-toolbar">
            <div className="catalog-search">
              <Search size={20} aria-hidden="true" />
              <input type="search" value={query} onChange={event => setQuery(event.target.value)}
                placeholder="Search by title or number" aria-label="Search by title or number" />
              {query && <button className="search-clear icon-button" type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={17} /></button>}
            </div>
            {state.kind === 'ready' && <div className="catalog-toolbar-actions">
              <button className="catalog-solved-filter" type="button" aria-pressed={solvedOnly} aria-label="Solved only"
                onClick={() => setSolvedOnly(value => !value)}>
                <CircleCheck size={17} aria-hidden="true" /> Solved <span>{solvedCount}</span>
              </button>
              <span className="catalog-count" role="status">{visible.length} / {problems.length}</span>
            </div>}
          </div>
          <ProblemsTable problems={visible} selectedTag={tag} />
          {state.kind === 'loading' && <EmptyState icon={<LoaderCircle className="loading-icon" size={25} />} title="Loading problems…" />}
          {state.kind === 'ready' && visible.length === 0 && (
            problems.length === 0
              ? <EmptyState icon={<ListTodo size={25} />} title="No problems yet" />
              : <EmptyState icon={<SearchX size={25} />} title={solvedOnly && solvedCount === 0 ? 'No solved problems yet' : 'No matching problems'}
                  action={<button type="button" className="button secondary" onClick={resetFilters}>Reset filters</button>} />
          )}
          {state.kind === 'sign-in' && (
            <EmptyState icon={<LockKeyhole size={25} />} title={accessToken ? 'Sign in again to open the catalog' : 'Sign in to browse problems'}
              action={<button className="button primary" type="button" onClick={onLogin}>Sign in</button>} />
          )}
          {(state.kind === 'error' || state.kind === 'not-found') && (
            <EmptyState icon={<CircleAlert size={25} />} title="Could not load problems"
              message={state.kind === 'not-found' ? 'The problem catalog is unavailable (HTTP 404).' : state.message}
              action={<button className="button secondary" type="button" onClick={retry}>Try again</button>} />
          )}
        </section>
      </div>
    </Page>
  )
}
