import { ApiError, request } from '../../api'
import { englishProblemDetails, englishProblemTitle } from './englishCatalog'

type ProblemSummary = {
  id: number
  title: string
  difficulty: string
}
export type ProblemListItem = ProblemSummary & { solved: boolean }

function isProblemSummary(value: unknown): value is ProblemSummary {
  if (typeof value !== 'object' || value === null) return false
  const { id, title, difficulty } = value as Record<string, unknown>
  return typeof id === 'number' && Number.isInteger(id) &&
    typeof title === 'string' && typeof difficulty === 'string'
}

// Allows older catalog responses that predate the solved field.
function isCatalogItem(value: unknown): value is ProblemSummary & { solved?: boolean } {
  return isProblemSummary(value) && (!('solved' in value) || typeof value.solved === 'boolean')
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
  return data.map(problem => ({ ...problem, title: englishProblemTitle(problem.title), solved: problem.solved ?? false }))
}

export type ProblemDetails = ProblemSummary & {
  description: string
  constraints?: string
  example?: { input: string; output: string }
}

export async function getProblem(id: string, accessToken: string | null, signal: AbortSignal): Promise<ProblemDetails> {
  const response = await request('/problems/' + encodeURIComponent(id), {
    signal,
    headers: accessToken ? { Authorization: 'Bearer ' + accessToken } : undefined,
  })
  const data: unknown = await response.json().catch(() => null)
  if (!isProblemSummary(data) || !('description' in data) || typeof data.description !== 'string') {
    throw new ApiError('The server returned invalid problem details.')
  }
  return { id: data.id, title: data.title, difficulty: data.difficulty, description: data.description, ...englishProblemDetails(data.title) }
}

type RunVerdict = 'PASSED' | 'WRONG_ANSWER'

export type RunResult = {
  status: RunVerdict
  runtimeMs?: number
  answer?: unknown
}

export async function runProblem(
  id: string, source: string, token: string, signal: AbortSignal,
): Promise<RunResult> {
  const response = await request('/problems/' + encodeURIComponent(id) + '/runs', {
    method: 'POST',
    signal,
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ language: 'java', source }),
  })

  const data: unknown = await response.json().catch(() => null)
  if (typeof data === 'object' && data !== null && 'status' in data &&
      (data.status === 'PASSED' || data.status === 'WRONG_ANSWER')) {
    const runtimeMs = 'runtimeMs' in data ? data.runtimeMs : undefined
    if (runtimeMs === undefined ||
        (typeof runtimeMs === 'number' && Number.isFinite(runtimeMs) && runtimeMs >= 0)) {
      return { status: data.status, runtimeMs, ...('answer' in data ? { answer: data.answer } : {}) }
    }
  }
  throw new ApiError('The server returned an invalid run result.')
}
