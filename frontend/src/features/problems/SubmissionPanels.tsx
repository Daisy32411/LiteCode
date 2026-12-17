// Submission history, verdicts, and inspectable failed test data.
import { useMemo, useState } from 'react'
import {
  AlertCircle, ArrowDownToLine, ArrowLeft, ArrowRight, CheckCircle2, Clock3,
  CodeXml, FileCode2, Hourglass, LoaderCircle, RefreshCw, Timer, XCircle, Copy,
} from 'lucide-react'
import type { FailedTest, SubmissionDetails, SubmissionHistory, SubmissionItem, SubmissionStatus } from './submissionsApi'
import { isJudging } from './submissionsApi'
import { SubmissionPerformancePanel } from './SubmissionPerformancePanel'
import { languages, type Language } from './editorSettings'

export const statusLabels: Record<SubmissionStatus, string> = {
  PENDING: 'Queued', RUNNING: 'Judging', PASSED: 'Accepted', WRONG_ANSWER: 'Wrong answer',
  COMPILE_ERROR: 'Compilation error', RUNTIME_ERROR: 'Runtime error',
  TIME_LIMIT_EXCEEDED: 'Time limit exceeded', OUTPUT_LIMIT_EXCEEDED: 'Output limit exceeded',
  JUDGE_ERROR: 'Judge unavailable',
}
export function formatRuntime(ms: number | null | undefined) {
  if (ms == null) return '—'
  if (ms === 0) return '0 ms'
  if (ms < .01) return '< 0.01 ms'
  return Number(ms.toFixed(2)) + ' ms'
}
export function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(value))
}
function StatusIcon({ status, size = 16 }: {status: SubmissionStatus; size?: number}) {
  if (status === 'PASSED') return <CheckCircle2 size={size} />
  if (status === 'RUNNING') return <LoaderCircle size={size} className="loading-icon" />
  if (status === 'PENDING') return <Hourglass size={size} />
  if (status === 'TIME_LIMIT_EXCEEDED') return <Timer size={size} />
  if (status === 'COMPILE_ERROR') return <FileCode2 size={size} />
  if (status === 'JUDGE_ERROR') return <AlertCircle size={size} />
  return <XCircle size={size} />
}
export function StatusBadge({ status }: { status: SubmissionStatus }) {
  return <span className="judge-status" data-status={status}><StatusIcon status={status} size={14} />{statusLabels[status]}</span>
}

export function HistoryPanel({ history, loading, error, page, onPage, onRefresh, onSelect, selected }: {
  history: SubmissionHistory | null
  loading: boolean
  error: string | null
  page: number
  onPage: (page: number) => void
  onRefresh: () => void
  onSelect: (item: SubmissionItem) => void
  selected: number | null
}) {
  return <div className="judge-page">
    <header className="judge-section-heading">
      <div><p className="work-eyebrow">YOUR ACTIVITY</p><h2>Submissions</h2><p>Every full check, saved with its original code.</p></div>
      <button className="work-icon" title="Refresh submissions" aria-label="Refresh submissions" disabled={loading} onClick={onRefresh}><RefreshCw size={16} className={loading ? 'loading-icon' : ''} /></button>
    </header>
    {error && <div className="judge-notice error"><AlertCircle size={17} /><div>{error}<button onClick={onRefresh}>Try again</button></div></div>}
    {loading && !history && <div className="judge-empty"><LoaderCircle size={25} className="loading-icon" /><b>Loading your submissions…</b></div>}
    {history && history.items.length === 0 && !error && <div className="judge-empty"><CodeXml size={30} /><b>No attempts yet</b><p>Submit your solution to check all tests and start your history.</p></div>}
    {history && history.items.length > 0 && <>
      <div className="history-caption"><span>{history.totalElements} {history.totalElements === 1 ? 'attempt' : 'attempts'}</span><span>Newest first</span></div>
      <div className="history-list">
        {history.items.map(item => <button type="button" key={item.id} className={'history-row' + (selected === item.id ? ' selected' : '')}
          onClick={() => onSelect(item)}>
          <div className="history-row-main"><StatusBadge status={item.status} /><span>#{item.id} · {formatDate(item.createdAt)}</span></div>
          <div className="history-row-metrics"><strong>{item.passedTests != null && item.totalTests != null ? item.passedTests + '/' + item.totalTests : '—'}</strong><span>{formatRuntime(item.runtimeMs)}</span></div>
          <ArrowRight size={15} className="history-arrow" />
        </button>)}
      </div>
      <div className="history-pagination">
        <button type="button" className="work-tool" disabled={loading || page <= 0} onClick={() => onPage(page - 1)}><ArrowLeft size={15} /> Previous</button>
        <span>{page + 1} / {Math.max(history.totalPages, 1)}</span>
        <button type="button" className="work-tool" disabled={loading || page + 1 >= history.totalPages} onClick={() => onPage(page + 1)}>Next <ArrowRight size={15} /></button>
      </div>
    </>}
  </div>
}

function downloadJson(value: unknown, name: string) {
  const text = JSON.stringify(value, null, 2) ?? 'null'
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url; link.download = name + '.json'; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function ValueBlock({ label, value, name }: { label: string; value: unknown; name: string }) {
  const text = useMemo(() => {
    const compact = JSON.stringify(value) ?? 'null'
    return compact.length < 1200 ? JSON.stringify(value, null, 2) ?? 'null' : compact
  }, [value])
  const limit = 10_000
  return <div className="test-value">
    <div className="test-value-heading"><span>{label}</span><button type="button" className="work-icon" onClick={() => downloadJson(value, name)}
      title="Download full JSON" aria-label={'Download ' + label}><ArrowDownToLine size={14} /></button></div>
    <pre>{text.length > limit ? text.slice(0, limit) + '\n…' : text}</pre>
    {text.length > limit && <small>Preview truncated. Download to view all {text.length.toLocaleString()} characters.</small>}
  </div>
}
function FailedCase({ test, submissionId }: { test: FailedTest; submissionId: number }) {
  return <section className="failed-case">
    <header><div><p className="work-eyebrow">FIRST FAILED CASE</p><h3>Test #{test.id}</h3></div><span>{test.name}</span></header>
    {test.args.map((arg, index) => <ValueBlock key={index} label={'Input · argument ' + (index + 1)} value={arg} name={'submission-' + submissionId + '-input-' + (index + 1)} />)}
    <ValueBlock label="Expected output" value={test.expected} name={'submission-' + submissionId + '-expected'} />
    {test.hasActual ? <ValueBlock label="Your output" value={test.actual} name={'submission-' + submissionId + '-actual'} />
      : <div className="test-value"><div className="test-value-heading"><span>Your output</span></div><pre className="no-output">No output returned</pre></div>}
  </section>
}

export function JudgementPanel({ detail, preview, loading, error, onRetry, onHistory, problemId, accessToken }: {
  detail: SubmissionDetails | null
  preview: SubmissionItem | null
  loading: boolean
  error: string | null
  onRetry: () => void
  onHistory: () => void
  problemId: string
  accessToken: string | null
}) {
  const [copied, setCopied] = useState(false)
  const item = detail ?? preview
  const pending = item && isJudging(item.status)
  const passed = item?.status === 'PASSED'
  const ratio = item?.passedTests != null && item.totalTests != null && item.totalTests > 0
    ? item.passedTests / item.totalTests * 100 : 0

  async function copyCode() {
    if (!detail) return
    try { await navigator.clipboard.writeText(detail.source); setCopied(true); setTimeout(() => setCopied(false), 1200) } catch { setCopied(false) }
  }

  return <div className="judge-page judgement-page">
    <button className="work-back" onClick={onHistory}><ArrowLeft size={15} /> All submissions</button>
    {!item && loading && <div className="judge-empty"><LoaderCircle size={28} className="loading-icon" /><b>Loading judgement…</b></div>}
    {!item && !loading && !error && <div className="judge-empty"><CheckCircle2 size={32} /><b>Ready when you are</b><p>Submit a solution to see its verdict and test results.</p></div>}
    {error && <div className="judge-notice error"><AlertCircle size={18} /><div>{error}<button onClick={onRetry}>Retry</button></div></div>}
    {item && <>
      <section className="verdict-hero" data-status={item.status} aria-live="polite">
        <div className="verdict-kicker"><span><StatusIcon status={item.status} size={26} /></span><small>SUBMISSION #{item.id}</small></div>
        <h2>{statusLabels[item.status]}</h2>
        <p>{pending ? item.status === 'PENDING' ? 'Waiting for the Java judge.' : 'Checking the full test suite…'
          : detail?.message ?? (passed ? 'Your solution passed every test.' : 'The solution did not pass the full check.')}</p>
        {item.totalTests != null && item.passedTests != null ? <div className="verdict-test-progress">
          <div><strong>{item.passedTests} / {item.totalTests}</strong><span>tests passed</span></div>
          <div className="verdict-track"><i style={{ width: ratio + '%' }} /></div>
        </div> : pending && <div className="verdict-track indeterminate"><i /></div>}
        <div className="verdict-meta"><Clock3 size={13} /> {formatDate(item.createdAt)} <span>·</span> <CodeXml size={14} /> {Object.hasOwn(languages, item.language) ? languages[item.language as Language] : item.language}</div>
      </section>
      {!pending && !passed && <div className="metric-grid">
        <div className="metric-tile"><Timer size={17} /><span>Runtime</span><strong>{formatRuntime(item.runtimeMs)}</strong><small>Sum of measured method runtimes</small></div>
        <div className="metric-tile"><CheckCircle2 size={17} /><span>Test cases</span><strong>{item.totalTests == null ? '—' : (item.passedTests ?? 0) + '/' + item.totalTests}</strong><small>Stopped at the first failure</small></div>
      </div>}
      {passed && accessToken && <SubmissionPerformancePanel key={item.id} problemId={problemId} submissionId={item.id}
        token={accessToken} runtimeMs={item.runtimeMs} memoryKb={item.memoryKb} />}
      {detail?.failedTest && <FailedCase test={detail.failedTest} submissionId={detail.id} />}
      {(detail?.diagnostic || detail?.failedTest?.diagnostic) && <section className="diagnostic-card"><h3>Diagnostics</h3><pre>{detail.diagnostic ?? detail.failedTest?.diagnostic}</pre></section>}
      {detail && <section className="snapshot-card"><header><div><p className="work-eyebrow">SUBMITTED CODE</p><h3>Solution snapshot</h3></div><button type="button" className="work-tool" onClick={copyCode}><Copy size={15} /> {copied ? 'Copied' : 'Copy'}</button></header><pre>{detail.source}</pre></section>}
    </>}
  </div>
}
