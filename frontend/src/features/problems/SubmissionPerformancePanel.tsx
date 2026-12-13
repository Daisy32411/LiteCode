// Displays the selected attempt alongside the judge's runtime and memory distributions.
import { useEffect, useState } from 'react'
import { AlertCircle, LoaderCircle, MemoryStick, Timer } from 'lucide-react'
import { ApiError } from '../../api'
import { getSubmissionPerformance, type PerformanceBucket, type PerformanceMetric, type SubmissionPerformance } from './submissionsApi'
import './performance.css'

type MetricKind = 'runtime' | 'memory'
type LoadState = { kind: 'loading' } | { kind: 'ready'; data: SubmissionPerformance } | { kind: 'error'; message: string }

const metricInfo = {
  runtime: { label: 'Runtime', icon: Timer },
  memory: { label: 'Memory', icon: MemoryStick },
}
const valueFormat = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 5 })
const boundFormat = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 9 })
const percentFormat = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })

// Describes one interval and how many other attempts it contains.
function bucketLabel(bucket: PerformanceBucket, format: (value: number) => string) {
  const range = bucket.lower === bucket.upper ? format(bucket.lower) : `${format(bucket.lower)} – ${format(bucket.upper)}`
  const attempts = bucket.count === 1 ? 'attempt' : 'attempts'
  return `${range} · ${bucket.count.toLocaleString()} ${attempts}${bucket.selected ? ' · Your result' : ''}`
}

// Plots counts from the API and highlights the interval containing the current result.
function Distribution({ metric, kind }: { metric: PerformanceMetric; kind: MetricKind }) {
  const { buckets } = metric
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const selected = buckets.find(bucket => bucket.selected)
  const active = (activeIndex === null ? null : buckets[activeIndex]) ?? selected
  const maxCount = Math.max(1, ...buckets.map(bucket => bucket.count))
  const largest = buckets[buckets.length - 1].upper
  const useMebibytes = kind === 'memory' && largest >= 1024
  const unit = kind === 'runtime' ? 'ms' : useMebibytes ? 'MiB' : 'KiB'
  const format = (value: number) => `${boundFormat.format(useMebibytes ? value / 1024 : value)} ${unit}`

  return <div className="performance-distribution">
    <div className="performance-plot" role="group" aria-label={`${metricInfo[kind].label} distribution across ${metric.comparedCount} other attempts`}>
      <div className="performance-axis" aria-hidden="true"><span>{maxCount.toLocaleString()}</span><span>0</span></div>
      <div className="performance-bars">
        {buckets.map((bucket, index) => {
          const label = bucketLabel(bucket, format)
          return <button key={index} type="button" className="performance-bar" data-selected={bucket.selected}
            aria-label={label} title={label}
            onMouseEnter={() => setActiveIndex(index)} onFocus={() => setActiveIndex(index)} onClick={() => setActiveIndex(index)}>
            <span style={{ height: `${bucket.count / maxCount * 100}%` }} />
          </button>
        })}
      </div>
    </div>
    <p className="performance-interval">{active ? bucketLabel(active, format) : `${metric.comparedCount.toLocaleString()} compared attempts`}</p>
  </div>
}

// Shows the measured value even while the comparison is loading or unavailable.
function MetricCard({ kind, measurement, metric }: { kind: MetricKind; measurement: number | null; metric?: PerformanceMetric }) {
  const { label, icon: Icon } = metricInfo[kind]
  const value = metric ? metric.value : measurement
  const useMebibytes = kind === 'memory' && value !== null && value >= 1024
  const unit = kind === 'runtime' ? 'ms' : useMebibytes ? 'MiB' : 'KiB'

  return <div className="performance-card" data-kind={kind}>
    <h4><Icon size={16} aria-hidden="true" /> {label}</h4>
    <div className="performance-value">
      <strong>{value === null ? '—' : valueFormat.format(useMebibytes ? value / 1024 : value)}</strong>{value !== null && <span>{unit}</span>}
    </div>
    {metric && metric.beatsPercent !== null && <p className="performance-beats">
      Beats <strong>{percentFormat.format(metric.beatsPercent / 100)}</strong> of {metric.comparedCount.toLocaleString()} {metric.comparedCount === 1 ? 'attempt' : 'attempts'}
    </p>}
    {metric && value === null && <p className="performance-note">No measurement for this attempt.</p>}
    {metric && value !== null && metric.beatsPercent === null && <p className="performance-note">No comparable attempts yet.</p>}
    {metric && metric.buckets.length > 0 && <Distribution metric={metric} kind={kind} />}
  </div>
}

// Loads the comparison separately so the verdict and submitted code remain available.
export function SubmissionPerformancePanel({ problemId, submissionId, token, runtimeMs, memoryKb }: {
  problemId: string; submissionId: number; token: string; runtimeMs: number | null; memoryKb: number | null
}) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' })
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getSubmissionPerformance(problemId, submissionId, token, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ kind: 'ready', data })
    }).catch(error => {
      if (controller.signal.aborted) return
      const status = error instanceof ApiError ? error.status : undefined
      const message = status === 401 ? 'Your session expired. Sign in again.'
        : status === 404 || status === 409 ? 'Performance comparison is unavailable for this attempt.'
          : 'Could not load the performance comparison.'
      setState({ kind: 'error', message })
    })
    return () => controller.abort()
  }, [problemId, submissionId, token, revision])

  const data = state.kind === 'ready' ? state.data : undefined
  return <section className="submission-performance" aria-label="Performance">
    <h3>Performance</h3>
    <div className="performance-grid">
      <MetricCard kind="runtime" measurement={runtimeMs} metric={data?.runtime} />
      <MetricCard kind="memory" measurement={memoryKb} metric={data?.memory} />
    </div>
    {state.kind === 'loading' && <p className="performance-feedback" role="status"><LoaderCircle size={15} className="loading-icon" /> Loading comparison…</p>}
    {state.kind === 'error' && <div className="performance-feedback" role="status">
      <AlertCircle size={15} /> <span>{state.message}</span>
      <button type="button" className="work-tool" onClick={() => {
        setState({ kind: 'loading' })
        setRevision(value => value + 1)
      }}>Retry</button>
    </div>}
  </section>
}
