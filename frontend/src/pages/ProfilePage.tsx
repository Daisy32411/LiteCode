import { Check, UserRound } from 'lucide-react'
import { Page } from '../components/Page'
import { AccountPanel } from '../features/profile/AccountPanel'
import type { AuthMode } from '../features/auth/types'
import '../features/profile/profile.css'
import { THEMES } from '../features/theme/themes'
import type { Theme } from '../features/theme/themes'

type Props = {
  theme: Theme
  accessToken: string | null
  onAuth: (mode: AuthMode) => void
  onThemeChange: (theme: Theme) => void
  onLogout: () => void
}

export function ProfilePage({ theme, accessToken, onThemeChange, onAuth, onLogout }: Props) {
  const options = Object.keys(THEMES) as Theme[]

  return (
    <Page title="Profile">
      <div className="profile-layout">
        {accessToken ? (
          <AccountPanel key={accessToken} token={accessToken} onLogin={() => onAuth('login')} onLogout={onLogout} />
        ) : (
          <section className="panel account-panel" aria-labelledby="account-title">
            <div className="account-heading">
              <span className="account-avatar" aria-hidden="true"><UserRound size={32} /></span>
              <div><h2 id="account-title">Account</h2><p className="account-email">Sign in to view your account.</p></div>
            </div>
            <div className="account-actions">
              <button type="button" className="button primary" onClick={() => onAuth('login')}>Sign in</button>
              <button type="button" className="button secondary" onClick={() => onAuth('register')}>Sign up</button>
            </div>
          </section>
        )}
        <section className="panel profile-panel" aria-labelledby="appearance-heading">
          <h2 id="appearance-heading">Appearance</h2>
          <fieldset className="theme-settings">
            <legend>Color theme</legend>
            <div className="theme-grid">
              {options.map(option => (
                <label className="theme-option" key={option}>
                  <input type="radio" name="theme" value={option} checked={theme === option}
                    onChange={() => onThemeChange(option)} />
                  <span className="theme-card">
                    <span className="theme-preview" data-theme={option} aria-hidden="true">
                      <span className="preview-toolbar"><i /><i /><i /></span>
                      <span className="preview-content"><i /><i /><i /></span>
                    </span>
                    <span className="theme-label">
                      {THEMES[option]}
                      {theme === option && <Check size={17} aria-hidden="true" />}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>
      </div>
    </Page>
  )
}
