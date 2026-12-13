import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Check, LogOut, Mail, UserRound } from 'lucide-react'
import { ApiError } from '../../api'
import { accountProfile, saveDisplayName } from './api'
import type { AccountProfile } from './api'

type Props = {
  token: string
  onLogin: () => void
  onLogout: () => void
}

export function AccountPanel({ token, onLogin, onLogout }: Props) {
  const [profile, setProfile] = useState<AccountProfile | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  const [saved, setSaved] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const saveRequest = useRef<AbortController | null>(null)

  function handleError(cause: unknown) {
    const status = cause instanceof ApiError ? cause.status : undefined
    setExpired(status === 401)
    const messages: Record<number, string> = {
      401: 'Your session expired. Sign in again.',
      403: 'Access to your profile was denied (HTTP 403).',
      404: 'Profile is unavailable (HTTP 404).',
    }
    setError((status && messages[status]) || (cause instanceof ApiError ? cause.message : 'Could not load your profile.'))
  }

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    setExpired(false)
    accountProfile(token, controller.signal).then(result => {
      if (controller.signal.aborted) return
      setProfile(result)
      setDisplayName(result.displayName ?? '')
    }).catch(cause => {
      if (!controller.signal.aborted) handleError(cause)
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => {
      controller.abort()
      saveRequest.current?.abort()
    }
  }, [token, attempt])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nickname = displayName.trim()
    if (!nickname || saving) return
    const controller = new AbortController()
    saveRequest.current = controller
    setError('')
    setSaved(false)
    setSaving(true)
    try {
      const updated = await saveDisplayName(token, nickname, controller.signal)
      if (controller.signal.aborted) return
      setProfile(updated)
      setDisplayName(updated.displayName ?? '')
      setSaved(true)
    } catch (cause) {
      if (!controller.signal.aborted) handleError(cause)
    } finally {
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  return (
    <section className="panel account-panel" aria-labelledby="account-title">
      <div className="account-heading">
        <span className="account-avatar" aria-hidden="true"><UserRound size={32} /></span>
        <div>
          <h2 id="account-title">{profile?.displayName?.trim() || 'Account'}</h2>
          {profile && <p className="account-email"><Mail size={17} aria-hidden="true" /> {profile.email}</p>}
        </div>
      </div>
      {loading && <p className="profile-message" role="status">Loading your account…</p>}
      {profile && (
        <form className="nickname-form" onSubmit={submit}>
          <label htmlFor="nickname">Display name</label>
          <div className="nickname-row">
            <input id="nickname" autoComplete="nickname" value={displayName} required maxLength={255}
              placeholder="Enter a display name" onChange={event => { setDisplayName(event.target.value); setSaved(false) }} />
            <button type="submit" className="button primary"
              disabled={saving || !displayName.trim() || displayName.trim() === (profile.displayName ?? '')}>
              {saving ? 'Saving…' : 'Save display name'}
            </button>
          </div>
        </form>
      )}
      {error && <p className="profile-message profile-error" role="alert">{error}</p>}
      {saved && <p className="profile-message profile-success" role="status"><Check size={18} /> Display name saved</p>}
      <div className="account-actions">
        {expired && <button type="button" className="button primary" onClick={onLogin}>Sign in again</button>}
        {error && !expired && !profile && (
          <button type="button" className="button secondary" onClick={() => setAttempt(value => value + 1)}>Try again</button>
        )}
        <button type="button" className="button secondary" onClick={onLogout}><LogOut size={18} /> Sign out</button>
      </div>
    </section>
  )
}
