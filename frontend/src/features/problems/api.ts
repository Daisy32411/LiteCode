import { ApiError, request } from '../../api'
import { englishProblemDetails, englishProblemTitle } from './englishCatalog'
import type { Language } from './editorSettings'

type ProblemSummary = {
  id: number
  title: string
  difficulty: string
}
export type ProblemListItem = ProblemSummary & { solved: boolean; tags: string[] }

function isProblemSummary(value: unknown): value is ProblemSummary {
  if (typeof value !== 'object' || value === null) return false
  const { id, title, difficulty } = value as Record<string, unknown>
  return typeof id === 'number' && Number.isInteger(id) &&
    typeof title === 'string' && typeof difficulty === 'string'
}

// Validates optional tags so the catalog can also read older responses.
function hasOptionalTags(value: ProblemSummary): value is ProblemSummary & { tags?: string[] } {
  return !('tags' in value) || (Array.isArray(value.tags) &&
    value.tags.every(tag => typeof tag === 'string' && tag.trim().length > 0))
}

function isCatalogItem(value: unknown): value is ProblemSummary & { solved?: boolean; tags?: string[] } {
  return isProblemSummary(value) && hasOptionalTags(value) &&
    (!('solved' in value) || typeof value.solved === 'boolean')
}

export async function listProblems(accessToken: string | null, signal: AbortSignal): Promise<ProblemListItem[]> {
  const response = await request('/problems', {
    signal,
    headers: accessToken ? { Authorization: 'Bearer ' + accessToken } : undefined,
  })
  const data: unknown = await response.json().catch(() => null)
  if (!Array.isArray(data) || !data.every(isCatalogItem)) {
    throw new ApiError('The server returned an invalid problem catalog.')
  }
  return data.map(problem => ({
    ...problem,
    title: englishProblemTitle(problem.title),
    solved: problem.solved ?? false,
    tags: [...new Set(problem.tags)],
  }))
}

export type ProblemDetails = ProblemSummary & {
  description: string
  tags: string[]
  constraints?: string
  example?: { input: string; output: string }
}

export async function getProblem(id: string, accessToken: string | null, signal: AbortSignal): Promise<ProblemDetails> {
  const response = await request('/problems/' + encodeURIComponent(id), {
    signal,
    headers: accessToken ? { Authorization: 'Bearer ' + accessToken } : undefined,
  })
  const data: unknown = await response.json().catch(() => null)
  if (!isProblemSummary(data) || !hasOptionalTags(data) || !('description' in data) || typeof data.description !== 'string') {
    throw new ApiError('The server returned invalid problem details.')
  }
  return {
    id: data.id,
    title: data.title,
    difficulty: data.difficulty,
    description: data.description,
    tags: [...new Set(data.tags)],
    ...englishProblemDetails(data.title),
  }
}

type ProgressCount = { solved: number; total: number }
export type TopicProgress = ProgressCount & { tag: string }
export type ProblemProgress = ProgressCount & { topics: TopicProgress[] }

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isProgressCount(value: unknown): value is ProgressCount {
  return typeof value === 'object' && value !== null && 'solved' in value && 'total' in value &&
    isCount(value.solved) && isCount(value.total) && value.solved <= value.total
}

function isTopicProgress(value: unknown): value is TopicProgress {
  return isProgressCount(value) && 'tag' in value &&
    typeof value.tag === 'string' && value.tag.trim().length > 0
}

// Loads the authenticated user's overall and per-topic progress.
export async function getProblemProgress(accessToken: string | null, signal: AbortSignal): Promise<ProblemProgress> {
  if (!accessToken) throw new ApiError('Sign in to view your progress.', [], 401)
  const response = await request('/problems/progress', {
    signal,
    headers: { Authorization: 'Bearer ' + accessToken },
  })
  const data: unknown = await response.json().catch(() => null)
  if (!isProgressCount(data) || !('topics' in data) || !Array.isArray(data.topics) ||
      !data.topics.every(isTopicProgress) || new Set(data.topics.map(topic => topic.tag)).size !== data.topics.length) {
    throw new ApiError('The server returned invalid progress data.')
  }
  return { solved: data.solved, total: data.total, topics: data.topics }
}

export type RunResult = {
  status: 'PASSED' | 'WRONG_ANSWER' | 'COMPLETED'
  runtimeMs?: number
  answer?: unknown
}

export async function runProblem(
  id: string, source: string, token: string, signal: AbortSignal, args?: unknown[], language: Language = 'java',
): Promise<RunResult> {
  const response = await request('/problems/' + encodeURIComponent(id) + '/runs', {
    method: 'POST',
    signal,
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ language, source, args }),
  })

  const data: unknown = await response.json().catch(() => null)
  if (typeof data === 'object' && data !== null && 'status' in data) {
    const status = data.status
    if ((status !== 'PASSED' && status !== 'WRONG_ANSWER' && status !== 'COMPLETED') ||
        (status === 'COMPLETED') !== (args !== undefined)) {
      throw new ApiError(args === undefined
        ? 'The server returned an invalid sample result.'
        : 'The server did not return a custom test result.')
    }
    if (status === 'COMPLETED' && !('answer' in data)) {
      throw new ApiError('The server did not return the custom test output.')
    }
    const runtimeMs = 'runtimeMs' in data ? data.runtimeMs : undefined
    if (runtimeMs === undefined ||
        (typeof runtimeMs === 'number' && Number.isFinite(runtimeMs) && runtimeMs >= 0)) {
      return { status, runtimeMs, ...('answer' in data ? { answer: data.answer } : {}) }
    }
  }
  throw new ApiError('The server returned an invalid run result.')
}
