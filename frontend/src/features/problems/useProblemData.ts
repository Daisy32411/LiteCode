import { useEffect, useState } from 'react'
import { ApiError } from '../../api'

type Result<T> =
  | { kind: 'loading' }
  | { kind: 'ready'; data: T }
  | { kind: 'sign-in' }
  | { kind: 'not-found' }
  | { kind: 'error'; message: string }

export function useProblemData<T>(
  load: (token: string | null, signal: AbortSignal) => Promise<T>,
  accessToken: string | null,
) {
  const [state, setState] = useState<Result<T>>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState({ kind: 'loading' })

    load(accessToken, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ kind: 'ready', data })
    }).catch(error => {
      if (controller.signal.aborted) return
      const status = error instanceof ApiError ? error.status : undefined
      if (status === 401 || status === 404) {
        setState({ kind: status === 401 ? 'sign-in' : 'not-found' })
        return
      }
      const message = status ? 'Server returned HTTP ' + status + '.'
        : error instanceof ApiError ? error.message : 'Could not reach the server.'
      setState({ kind: 'error', message })
    })

    return () => controller.abort()
  }, [accessToken, attempt, load])

  return { state, retry: () => setAttempt(value => value + 1) }
}
