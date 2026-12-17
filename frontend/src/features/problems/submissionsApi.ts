// API types and validation for submissions, judging, and performance comparisons.
import { ApiError, request } from '../../api'
import type { Language } from './editorSettings'

export const statuses = [
  'PENDING', 'RUNNING', 'PASSED', 'WRONG_ANSWER', 'COMPILE_ERROR',
  'RUNTIME_ERROR', 'TIME_LIMIT_EXCEEDED', 'OUTPUT_LIMIT_EXCEEDED', 'JUDGE_ERROR',
] as const
export type SubmissionStatus = typeof statuses[number]
export type SubmissionItem = {
  id: number
  problemId: number
  language: string
  status: SubmissionStatus
  runtimeMs: number | null
  memoryKb: number | null
  passedTests: number | null
  totalTests: number | null
  createdAt: string
  finishedAt: string | null
}
export type FailedTest = {
  id: number
  name: string
  args: unknown[]
  expected: unknown
  actual: unknown
  hasActual: boolean
  message: string | null
  diagnostic: string | null
}
export type SubmissionDetails = SubmissionItem & {
  source: string
  failedTest: FailedTest | null
  message: string | null
  diagnostic: string | null
}
export type SubmissionHistory = {
  items: SubmissionItem[]
  page: number
  totalPages: number
  totalElements: number
}
export type PerformanceBucket = {
  lower: number
  upper: number
  count: number
  selected: boolean
}
export type PerformanceMetric = {
  value: number | null
  comparedCount: number
  beatsPercent: number | null
  buckets: PerformanceBucket[]
}
export type SubmissionPerformance = { runtime: PerformanceMetric; memory: PerformanceMetric }

const invalid = () => new ApiError('The server returned an invalid submission response.')
const rec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const id = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
const measurement = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const date = (v: unknown): v is string => typeof v === 'string' && Number.isFinite(Date.parse(v))
const nullableString = (v: unknown): string | null => typeof v === 'string' ? v : null

function item(v: unknown): SubmissionItem {
  if (!rec(v) || !id(v.id) || !id(v.problemId) || typeof v.language !== 'string'
    || !statuses.includes(v.status as SubmissionStatus) || !date(v.createdAt)
    || (v.runtimeMs != null && !measurement(v.runtimeMs))
    || (v.memoryKb != null && !id(v.memoryKb))
    || (v.passedTests != null && !count(v.passedTests))
    || (v.totalTests != null && !count(v.totalTests))
    || (v.finishedAt != null && !date(v.finishedAt))) throw invalid()
  return {
    id: v.id, problemId: v.problemId, language: v.language,
    status: v.status as SubmissionStatus,
    runtimeMs: v.runtimeMs as number | null ?? null,
    memoryKb: v.memoryKb as number | null ?? null,
    passedTests: v.passedTests as number | null ?? null,
    totalTests: v.totalTests as number | null ?? null,
    createdAt: v.createdAt, finishedAt: v.finishedAt as string | null ?? null,
  }
}
function failed(v: unknown): FailedTest | null {
  if (v == null) return null
  if (!rec(v) || !id(v.id) || typeof v.name !== 'string' || !Array.isArray(v.args)
    || typeof v.hasActual !== 'boolean') throw invalid()
  return {
    id: v.id, name: v.name, args: v.args, expected: v.expected,
    actual: v.actual, hasActual: v.hasActual,
    message: nullableString(v.message), diagnostic: nullableString(v.diagnostic),
  }
}

// Reads the histogram intervals, counts, and the selected interval from the judge API.
function parseMetric(value: unknown): PerformanceMetric {
  const invalidMetric = 'The server returned invalid performance data.'
  if (!rec(value) || !count(value.comparedCount) || !Array.isArray(value.buckets)
    || (value.value !== null && !measurement(value.value))
    || (value.beatsPercent !== null && (!measurement(value.beatsPercent) || value.beatsPercent > 100))) {
    throw new ApiError(invalidMetric)
  }
  const buckets = value.buckets.map((bucket: unknown): PerformanceBucket => {
    if (!rec(bucket) || !measurement(bucket.lower) || !measurement(bucket.upper)
      || bucket.lower > bucket.upper || !count(bucket.count) || typeof bucket.selected !== 'boolean') {
      throw new ApiError(invalidMetric)
    }
    return { lower: bucket.lower, upper: bucket.upper, count: bucket.count, selected: bucket.selected }
  })
  return { value: value.value, comparedCount: value.comparedCount, beatsPercent: value.beatsPercent, buckets }
}
function path(problemId: string) {
  return '/problems/' + encodeURIComponent(problemId) + '/submissions'
}
function auth(token: string) {
  return { Authorization: 'Bearer ' + token }
}

export async function submitProblem(
  problemId: string, source: string, token: string, signal: AbortSignal, language: Language = 'java',
): Promise<SubmissionItem> {
  const res = await request(path(problemId), {
    method: 'POST', signal, headers: { ...auth(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ language, source }),
  })
  return item(await res.json().catch(() => null))
}

export async function getSubmissions(problemId: string, token: string, page: number, size: number, signal: AbortSignal): Promise<SubmissionHistory> {
  const res = await request(path(problemId) + '?page=' + page + '&size=' + size, { signal, headers: auth(token) })
  const v: unknown = await res.json().catch(() => null)
  if (!rec(v) || !Array.isArray(v.items) || !count(v.page) || !count(v.totalPages) || !count(v.totalElements)) throw invalid()
  return { items: v.items.map(item), page: v.page, totalPages: v.totalPages, totalElements: v.totalElements }
}

export async function getSubmission(problemId: string, submissionId: number, token: string, signal: AbortSignal): Promise<SubmissionDetails> {
  const res = await request(path(problemId) + '/' + submissionId, { signal, headers: auth(token) })
  const v: unknown = await res.json().catch(() => null)
  if (!rec(v) || typeof v.source !== 'string') throw invalid()
  return {
    ...item(v), source: v.source, failedTest: failed(v.failedTest),
    message: nullableString(v.message), diagnostic: nullableString(v.diagnostic),
  }
}

// Loads time and memory comparisons for the selected accepted submission.
export async function getSubmissionPerformance(problemId: string, submissionId: number, token: string, signal: AbortSignal): Promise<SubmissionPerformance> {
  const res = await request(path(problemId) + '/' + submissionId + '/performance', { signal, headers: auth(token) })
  const value: unknown = await res.json().catch(() => null)
  if (!rec(value)) throw new ApiError('The server returned invalid performance data.')
  return { runtime: parseMetric(value.runtime), memory: parseMetric(value.memory) }
}

export function isJudging(status: SubmissionStatus) {
  return status === 'PENDING' || status === 'RUNNING'
}
