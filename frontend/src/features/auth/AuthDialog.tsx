import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Check, Eye, EyeOff, Fingerprint, X } from 'lucide-react'
import { ApiError, register, signIn } from '../../api'
import type { Field } from '../../api'
import type { AuthMode } from './types'
import './auth.css'

export function AuthDialog({ initialMode, close, onLogin }: { initialMode: AuthMode, close: () => void, onLogin: (token: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState(initialMode)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  const [notice, setNotice] = useState('')
  const registering = mode === 'register'

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode)
    setPassword('')
    setShowPassword(false)
    setError(null)
    setNotice('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setNotice('')
    try {
      const credentials = { email: email.trim(), password }
      if (registering) {
        await register({ ...credentials, username: username.trim() })
        switchMode('login')
        setNotice('Account created. You can now sign in.')
      } else {
        const token = await signIn(credentials)
        onLogin(token)
      }
    } catch (cause) {
      if (!registering && cause instanceof ApiError && cause.status === 401) {
        setError(new ApiError('Invalid email or password.', ['email', 'password'], 401))
      } else {
        setError(cause instanceof ApiError ? cause : new ApiError('Could not complete the request.'))
      }
    } finally {
      setPending(false)
    }
  }

  function invalid(field: Field) {
    return error?.fields.includes(field) || undefined
  }

  return <dialog ref={dialog} className="auth-dialog" aria-labelledby="auth-title"
    onCancel={(event) => { event.preventDefault(); if (!pending) close() }}>
    <button className="icon-button close-dialog" type="button" onClick={close} disabled={pending} aria-label="Close"><X size={21} /></button>
    <div className="dialog-icon"><Fingerprint size={24} /></div>
    <h2 id="auth-title">{registering ? 'Create an account' : 'Sign in to LiteCode'}</h2>
    <form onSubmit={submit} onInvalid={event => {
      const field = event.target
      if (!(field instanceof HTMLInputElement)) return

      if (field.name === 'email') {
        setError(new ApiError('Enter an email address, such as name@example.com.', ['email']))
      } else if (field.name === 'password') {
        setError(new ApiError('Enter your password.', ['password']))
      } else if (field.name === 'username') {
        setError(new ApiError('Enter a username.', ['username']))
      }
    }}>
      {registering && <label>Username
        <input required autoComplete="username" name="username" maxLength={255} value={username}
          onChange={(event) => setUsername(event.target.value)} aria-invalid={invalid('username')} />
      </label>}
      <label>Email
        <input required type="email" autoComplete={registering ? 'email' : 'username'} name="email" maxLength={255} value={email}
          onChange={(event) => setEmail(event.target.value)} aria-invalid={invalid('email')} />
      </label>
      <label>Password
        <span className="password-input">
          <input required type={showPassword ? 'text' : 'password'} name="password"
            autoComplete={registering ? 'new-password' : 'current-password'} value={password}
            onChange={(event) => setPassword(event.target.value)} aria-invalid={invalid('password')} />
          <button className="icon-button" type="button" onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}>
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
      </label>
      {error && <p className="form-error" role="alert">{error.message}</p>}
      {notice && <p className="form-notice" role="status"><Check size={16} /> {notice}</p>}
      <button className="button primary submit" disabled={pending} type="submit">
        {pending ? 'Please wait…' : registering ? 'Sign up' : 'Sign in'} <ArrowRight size={17} />
      </button>
    </form>
    <div className="mode-switch">
      {registering ? 'Already have an account?' : 'Need an account?'}
      <button type="button" disabled={pending} onClick={() => switchMode(registering ? 'login' : 'register')}>
        {registering ? 'Sign in' : 'Sign up'}
      </button>
    </div>
  </dialog>
}
