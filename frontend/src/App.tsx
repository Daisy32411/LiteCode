import { useEffect, useLayoutEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { ApiError, verifySession } from './api'
import { readAccessToken, storeAccessToken } from './features/auth/session'
import { Header } from './components/Header'
import { AuthDialog } from './features/auth/AuthDialog'
import type { AuthMode } from './features/auth/types'
import { applyTheme, readTheme } from './features/theme/themes'
import { DiscussPage } from './pages/DiscussPage'
import { HomePage } from './pages/HomePage'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { ProblemPage } from './pages/ProblemPage'
import { ProblemsPage } from './pages/ProblemsPage'
import { ProgressPage } from './pages/ProgressPage'
import { ProfilePage } from './pages/ProfilePage'
import { StorePage } from './pages/StorePage'

export function App() {
  const [mode, setMode] = useState<AuthMode | null>(null)
  const [accessToken, setAccessToken] = useState(readAccessToken)
  const signedIn = accessToken !== null
  const [theme, setTheme] = useState(readTheme)

  useLayoutEffect(() => applyTheme(theme), [theme])

  useEffect(() => {
    storeAccessToken(accessToken)
    if (!accessToken) return

    const controller = new AbortController()
    verifySession(accessToken, controller.signal).catch(error => {
      if (!controller.signal.aborted && error instanceof ApiError && error.status === 401) {
        setAccessToken(null)
      }
    })
    return () => controller.abort()
  }, [accessToken])

  function onLogin(token: string) {
    setAccessToken(token)
    setMode(null)
  }

  return (
    <>
      <Header signedIn={signedIn} onAuth={setMode} />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/problems" element={
          <ProblemsPage accessToken={accessToken} onLogin={() => setMode('login')} />
        } />
        <Route path="/problems/:id" element={
          <ProblemPage accessToken={accessToken} onLogin={() => setMode('login')} light={theme === 'light'} />
        } />
        <Route path="/progress" element={
          <ProgressPage accessToken={accessToken} onLogin={() => setMode('login')} />
        } />
        <Route path="/discuss" element={<DiscussPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/store" element={<StorePage />} />
        <Route path="/profile" element={
          <ProfilePage theme={theme} accessToken={accessToken} onThemeChange={setTheme}
            onAuth={setMode} onLogout={() => setAccessToken(null)} />
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {mode && <AuthDialog initialMode={mode} close={() => setMode(null)} onLogin={onLogin} />}
    </>
  )
}
