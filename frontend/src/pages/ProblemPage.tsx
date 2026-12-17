import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen, ChevronLeft, ChevronRight, CircleAlert, CodeXml,
  FileQuestion, FlaskConical, List, LoaderCircle, LockKeyhole, Play, RotateCcw, Send, Shuffle,
} from 'lucide-react'
import { Link, useParams } from 'react-router'
import { EmptyState } from '../components/EmptyState'
import { ApiError } from '../api'
import { getProblem, listProblems, runProblem, type ProblemDetails } from '../features/problems/api'
import { getSubmission, getSubmissions, isJudging, submitProblem, type SubmissionDetails, type SubmissionHistory, type SubmissionItem } from '../features/problems/submissionsApi'
import { Difficulty } from '../features/problems/Difficulty'
import { ProblemTopics } from '../features/problems/ProblemTopics'
import type { CodeEditorHandle } from '../features/problems/CodeEditor'
import { useProblemData } from '../features/problems/useProblemData'
import { languages, readLanguage, type Language } from '../features/problems/editorSettings'
import { supportsJavaRun } from '../features/problems/javaStarter'
import { useDockLayout, type TabId } from '../features/problems/dockLayout'
import { DockMenu, DockWorkspace } from '../features/problems/DockWorkspace'
import { HistoryPanel, JudgementPanel } from '../features/problems/SubmissionPanels'
import { CustomTestPanel, Example, RunPanel, type RunState } from '../features/problems/RunPanels'
import '../features/problems/problems.css'
import '../features/problems/workspace.css'

const CodeEditor = lazy(() => import('../features/problems/CodeEditor'))
type Props = { accessToken: string | null; onLogin: () => void; light: boolean }

export function ProblemPage(props: Props) {
  const { id = '' } = useParams()
  const [shuffledOrder, setShuffledOrder] = useState<Map<number, number> | null>(null)
  const validId = /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9_223_372_036_854_775_807n
  const { state: catalog } = useProblemData(listProblems, props.accessToken)
  const catalogProblems = catalog.kind === 'ready' ? catalog.data : []
  const problems = shuffledOrder ? [...catalogProblems].sort((a, b) =>
    (shuffledOrder.get(a.id) ?? shuffledOrder.size) - (shuffledOrder.get(b.id) ?? shuffledOrder.size),
  ) : catalogProblems
  const current = problems.findIndex(problem => String(problem.id) === id)

  // Shuffles the next problems once and keeps that order as the user moves through it.
  function toggleShuffle() {
    if (shuffledOrder) {
      setShuffledOrder(null)
      return
    }
    const currentProblem = problems[current]
    if (!currentProblem) return

    const remainingIds = problems.filter(problem => problem.id !== currentProblem.id).map(problem => problem.id)
    for (let index = remainingIds.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1))
      const picked = remainingIds[other]
      remainingIds[other] = remainingIds[index]
      remainingIds[index] = picked
    }
    setShuffledOrder(new Map([currentProblem.id, ...remainingIds].map((problemId, position) => [problemId, position])))
  }

  const nav = <nav className="work-navigation" aria-label="Problem navigation">
    <Link to="/problems" className="work-catalog"><List size={17} /> <span>Problems</span></Link>
    <span className="work-divider" />
    <ProblemArrow problem={current > 0 ? problems[current - 1] : undefined} direction="Previous" />
    <ProblemArrow problem={current >= 0 ? problems[current + 1] : undefined} direction="Next" />
    {current >= 0 && <span className="work-position">{current + 1} / {problems.length}</span>}
    <button type="button" className="work-icon work-shuffle" aria-label="Shuffle problem order" title="Shuffle problem order"
      aria-pressed={shuffledOrder !== null} disabled={current < 0 || problems.length < 2} onClick={toggleShuffle}><Shuffle size={17} aria-hidden="true" /></button>
  </nav>

  return <main className="challenge">
    {validId
      ? <ProblemContent key={id + ':' + (props.accessToken ?? '')} id={id} nav={nav} {...props} />
      : <><div className="work-toolbar">{nav}</div><section className="panel"><EmptyState icon={<FileQuestion size={25} />} title="Problem not found" /></section></>}
  </main>
}

function ProblemArrow({ problem, direction }: { problem?: { id: number; title: string }; direction: 'Previous' | 'Next' }) {
  const Icon = direction === 'Previous' ? ChevronLeft : ChevronRight
  return problem ? <Link className="work-icon" to={'/problems/' + problem.id} aria-label={direction + ' problem'} title={direction + ': ' + problem.title}><Icon size={19} /></Link>
    : <button type="button" className="work-icon" aria-label={direction + ' problem'} disabled><Icon size={19} /></button>
}

const messageOf = (error: unknown, fallback: string) => error instanceof ApiError
  ? error.status === 401 ? 'Your session expired. Sign in again.' : error.message : fallback

function ProblemContent({ id, nav, accessToken, onLogin, light }: Props & { id: string; nav: ReactNode }) {
  const load = useCallback((token: string | null, signal: AbortSignal) => getProblem(id, token, signal), [id])
  const { state, retry } = useProblemData(load, accessToken)
  const dock = useDockLayout()
  const [language, setLanguage] = useState(readLanguage)
  const [runState, setRunState] = useState<RunState>({ kind: 'idle' })
  const [customRunState, setCustomRunState] = useState<RunState>({ kind: 'idle' })
  const [customValues, setCustomValues] = useState<Record<string, string>>({})
  const [draftLanguage, setDraftLanguage] = useState<Language | null>(null)
  const codeEditor = useRef<CodeEditorHandle | null>(null)
  const source = useRef('')
  const drafts = useRef<Partial<Record<Language, string>>>({})
  const activeRun = useRef<AbortController | null>(null)
  const activeSubmit = useRef<AbortController | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [history, setHistory] = useState<SubmissionHistory | null>(null)
  const [historyPage, setHistoryPage] = useState(0)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [historyRevision, setHistoryRevision] = useState(0)
  const refreshHistory = useCallback(() => setHistoryRevision(v => v + 1), [])

  const [preview, setPreview] = useState<SubmissionItem | null>(null)
  const [detail, setDetail] = useState<SubmissionDetails | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [detailRevision, setDetailRevision] = useState(0)
  const selectedId = preview?.id ?? null
  const judging = (detail ?? preview) != null && isJudging((detail ?? preview)!.status)

  const supportsRun = supportsJavaRun(id) && (language === 'java' || language === 'python')
  const running = runState.kind === 'running' || customRunState.kind === 'running'
  const canRun = supportsRun && accessToken !== null && draftLanguage === language && !running && !submitting && !judging
  const canSubmit = canRun

  const updateSource = useCallback((currentLanguage: Language, draft: string) => {
    source.current = draft
    drafts.current[currentLanguage] = draft
    setDraftLanguage(draft.trim() ? currentLanguage : null)
  }, [])

  useEffect(() => () => {
    activeRun.current?.abort()
    activeSubmit.current?.abort()
  }, [])

  useEffect(() => {
    if (!accessToken || !supportsJavaRun(id)) return
    const controller = new AbortController()
    setHistoryLoading(true)
    setHistoryError(null)
    getSubmissions(id, accessToken, historyPage, 20, controller.signal).then(value => {
      if (!controller.signal.aborted) setHistory(value)
    }).catch(error => {
      if (!controller.signal.aborted) setHistoryError(messageOf(error, 'Could not load submissions.'))
    }).finally(() => {
      if (!controller.signal.aborted) setHistoryLoading(false)
    })
    return () => controller.abort()
  }, [id, accessToken, historyPage, historyRevision])

  useEffect(() => {
    if (!history?.items.some(item => isJudging(item.status))) return
    const timer = setTimeout(refreshHistory, 2200)
    return () => clearTimeout(timer)
  }, [history, refreshHistory])

  useEffect(() => {
    if (!accessToken || selectedId === null) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    setDetailLoading(true)
    setDetailError(null)
    async function poll() {
      try {
        const value = await getSubmission(id, selectedId!, accessToken!, controller.signal)
        if (controller.signal.aborted) return
        setDetail(value)
        setDetailLoading(false)
        if (isJudging(value.status)) {
          timer = setTimeout(poll, 1200)
        } else {
          refreshHistory()
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setDetailLoading(false)
          setDetailError(messageOf(error, 'Could not load the judgement.'))
        }
      }
    }
    void poll()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [id, accessToken, selectedId, detailRevision, refreshHistory])

  function changeLanguage(value: Language) {
    setLanguage(value)
    setDraftLanguage(null)
    setRunState({ kind: 'idle' })
    setCustomRunState({ kind: 'idle' })
    try { localStorage.setItem('litecode.editor-language', value) } catch { /* optional preference */ }
  }

  function openSubmission(item: SubmissionItem) {
    setDetailError(null)
    if (selectedId !== item.id) setDetail(null)
    else setDetailRevision(v => v + 1)
    setPreview(item)
    dock.open('submission')
  }

  // Runs the sample or custom arguments using the same execution lock.
  async function run(args?: unknown[]) {
    if (!canRun || !accessToken || activeRun.current || activeSubmit.current) return
    const setResult = args === undefined ? setRunState : setCustomRunState
    const controller = new AbortController()
    activeRun.current = controller
    setResult({ kind: 'running' })
    if (args === undefined) dock.open('run')
    try {
      const result = await runProblem(id, source.current, accessToken, controller.signal, args, language)
      if (!controller.signal.aborted) setResult({ kind: 'complete', result })
    } catch (error) {
      if (!controller.signal.aborted) setResult({ kind: 'error', message: messageOf(error, 'Could not run the solution.') })
    } finally {
      activeRun.current = null
    }
  }

  async function submit() {
    if (!canSubmit || !accessToken || activeSubmit.current || activeRun.current) return
    const controller = new AbortController()
    activeSubmit.current = controller
    setSubmitting(true)
    setPreview(null)
    setDetail(null)
    setDetailError(null)
    dock.open('submission')
    try {
      const item = await submitProblem(id, source.current, accessToken, controller.signal, language)
      if (controller.signal.aborted) return
      setHistoryPage(0)
      setPreview(item)
      refreshHistory()
    } catch (error) {
      if (!controller.signal.aborted) setDetailError(messageOf(error, 'Could not submit the solution.'))
    } finally {
      if (!controller.signal.aborted) setSubmitting(false)
      activeSubmit.current = null
    }
  }

  const toolbar = <div className="work-toolbar">
    {nav}
    {state.kind === 'ready' && <>
      <span className="work-task-name">{state.data.title}</span>
      <div className="work-actions">
        <button className="work-run-button" type="button" onClick={() => void run()} disabled={!canRun}
          title={supportsRun ? 'Run the public sample' : 'Execution is unavailable for this selection'}>
          {runState.kind === 'running' ? <LoaderCircle size={16} className="loading-icon" /> : <Play size={16} />}
          <span>{runState.kind === 'running' ? 'Running' : 'Run'}</span>
        </button>
        <button className="work-submit-button" type="button" onClick={submit} disabled={!canSubmit}
          title="Check every test and save a submission">
          {submitting || judging ? <LoaderCircle size={16} className="loading-icon" /> : <Send size={16} />}
          <span>{submitting ? 'Sending' : judging ? 'Judging' : 'Submit'}</span>
        </button>
        <span className="work-divider" />
        <DockMenu dock={dock} />
      </div>
    </>}
  </div>

  if (state.kind !== 'ready') return <>
    {toolbar}
    <section className="panel" aria-live="polite">
      {state.kind === 'loading' && <EmptyState icon={<LoaderCircle className="loading-icon" size={25} />} title="Loading problem…" />}
      {state.kind === 'sign-in' && <EmptyState icon={<LockKeyhole size={25} />} title="Sign in to open this problem" action={<button className="button primary" onClick={onLogin}>Sign in</button>} />}
      {state.kind === 'not-found' && <EmptyState icon={<FileQuestion size={25} />} title="Problem not found" />}
      {state.kind === 'error' && <EmptyState icon={<CircleAlert size={25} />} title="Could not load the problem" message={state.message}
        action={<button className="button secondary" onClick={retry}>Try again</button>} />}
    </section>
  </>

  const problem = state.data
  function render(tab: TabId) {
    switch (tab) {
      case 'statement': return <ProblemStatement problem={problem} />
      case 'history': return <HistoryPanel history={history} loading={historyLoading} error={historyError} page={historyPage}
        onPage={setHistoryPage} onRefresh={refreshHistory} selected={selectedId} onSelect={openSubmission} />
      case 'submission': return <JudgementPanel detail={detail} preview={preview} loading={detailLoading || submitting}
        error={detailError} problemId={id} accessToken={accessToken} onRetry={() => selectedId !== null ? setDetailRevision(v => v + 1) : void submit()}
        onHistory={() => dock.open('history')} />
      case 'editor': return <div className="work-editor">
        <div className="work-editor-toolbar"><CodeXml size={17} /><select className="work-language" aria-label="Programming language"
          value={language} disabled={running} onChange={event => changeLanguage(event.target.value as Language)}>
          {Object.entries(languages).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
          <button type="button" className="work-icon editor-reset" title="Reset to starter code" aria-label="Reset to starter code"
            onClick={() => codeEditor.current?.resetToStarter()}><RotateCcw size={16} aria-hidden="true" /></button>
          <span className="editor-note">{supportsRun
            ? (language === 'python' ? 'Python 3.12 · Solution.py' : 'Java 21 · Solution.java')
            : 'Editor only · execution unavailable'}</span>
          <span className="editor-autosave">Local draft</span>
        </div>
        <div className="challenge-code-body"><Suspense fallback={<div className="judge-empty"><LoaderCircle size={24} className="loading-icon" /><span>Loading editor…</span></div>}>
          <CodeEditor key={language} ref={codeEditor} id={id} language={language} light={light} initialDraft={drafts.current[language]} onSourceChange={updateSource} />
        </Suspense></div>
      </div>
      case 'example': return <div className="test-pane">
        <header className="test-pane-heading"><FlaskConical size={17} /><h3>Public example</h3></header>
        {problem.example ? <Example example={problem.example} /> : <p className="challenge-hint">No sample test is available.</p>}
      </div>
      case 'custom': return <CustomTestPanel id={id} language={language} values={customValues} canRun={canRun} supportsRun={supportsRun} state={customRunState}
        onChange={(name, value) => {
          setCustomValues(previous => ({ ...previous, [name]: value }))
          setCustomRunState({ kind: 'idle' })
        }} onRun={args => void run(args)} />
      case 'run': return <RunPanel state={runState} supportsRun={supportsRun} example={problem.example} />
    }
  }
  return <>
    {toolbar}
    <DockWorkspace dock={dock} render={render} />
  </>
}

function ProblemStatement({ problem }: { problem: ProblemDetails }) {
  return <article className="problem-reading">
    <div className="problem-reading-top"><span className="work-eyebrow"><BookOpen size={14} /> PROBLEM {String(problem.id).padStart(2, '0')}</span><Difficulty value={problem.difficulty} /></div>
    <h1>{problem.title}</h1>
    <ProblemTopics tags={problem.tags} />
    <p className="problem-description">{problem.description}</p>
    {problem.example && <section><h2><FlaskConical size={16} /> Example</h2><Example example={problem.example} /></section>}
    {problem.constraints && <section><h2>Constraints</h2><p className="problem-constraints">{problem.constraints}</p></section>}
  </article>
}

