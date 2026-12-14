import { ChevronRight, CodeXml, UserRound } from 'lucide-react'
import { Link, NavLink, useMatch } from 'react-router'
import type { AuthMode } from '../features/auth/types'

const links = [
  { to: '/', label: 'Home' },
  { to: '/problems', label: 'Problems' },
  { to: '/progress', label: 'Progress' },
  { to: '/discuss', label: 'Discuss' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/store', label: 'Store' },
]

type Props = {
  signedIn: boolean
  onAuth: (mode: AuthMode) => void
}

export function Header({ signedIn, onAuth }: Props) {
  const workspace = useMatch('/problems/:id')

  return (
    <header className={workspace ? 'site-header workspace-header' : 'site-header'}>
      <div className="frame header-inner">
        <Link className="wordmark" to="/" aria-label="LiteCode home">
          <span className="brand-mark"><CodeXml size={24} aria-hidden="true" /></span>
          <span>Lite<span className="wordmark-accent">Code</span></span>
        </Link>

        <nav className="navigation" aria-label="Main navigation">
          {links.map(({ to, label }) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        </nav>

        <div className="header-actions">
          {!signedIn && (
            <>
              <button className="button ghost sign-in" type="button" onClick={() => onAuth('login')}>Sign in</button>
              <button className="button secondary register" type="button" onClick={() => onAuth('register')}>Sign up</button>
            </>
          )}
          <NavLink to="/profile" className="profile-link" aria-label="Profile" title="Profile">
            <span className="profile-link-icon"><UserRound size={21} aria-hidden="true" /></span>
            <span>Profile</span>
            <ChevronRight size={16} aria-hidden="true" className="profile-chevron" />
          </NavLink>
        </div>
      </div>
    </header>
  )
}
