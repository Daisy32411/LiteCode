export type Field = 'username' | 'email' | 'password'
type Registration = Record<Field, string>
type Credentials = Omit<Registration, 'username'>

export class ApiError extends Error {
  constructor(
    message: string,
    readonly fields: Field[] = [],
    readonly status?: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function request(path: string, options: RequestInit) {
  let response: Response
  try {
    response = await fetch('/api' + path, options)
  } catch {
    throw new ApiError('Could not reach the server. Try again.')
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    const fallback = response.status === 401
      ? 'Invalid email or password.'
      : response.status === 409
        ? 'An account already uses this email.'
        : 'The server could not process the request. Try again.'
    // Runner errors contain an English ProblemDetail message from the backend.
    const isRunRequest = /^\/problems\/[^/]+\/(?:runs|submissions)(?:[/?]|$)/.test(path)
    const detail = isRunRequest && typeof problem?.detail === 'string' && problem.detail.trim()
      ? problem.detail
      : fallback
    const fields = Array.isArray(problem?.fields) ? problem.fields : []
    throw new ApiError(
      detail,
      response.status === 409 ? ['email'] : fields,
      response.status,
    )
  }

  return response
}

function post(data: Registration | Credentials): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
}

export async function register(data: Registration) {
  await request('/auth/register', post(data))
}

export async function signIn(data: Credentials): Promise<string> {
  const response = await request('/auth/login', post(data))
  const body = await response.json().catch(() => null)
  if (typeof body?.accessToken !== 'string' || !body.accessToken) {
    throw new ApiError('The server did not return a sign-in token.')
  }
  return body.accessToken
}

export async function verifySession(token: string, signal?: AbortSignal): Promise<void> {
  await request('/users/me', { signal, headers: { Authorization: 'Bearer ' + token } })
}
