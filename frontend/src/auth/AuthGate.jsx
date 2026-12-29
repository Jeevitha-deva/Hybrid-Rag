import { useEffect, useState } from 'react'
import { getMe, logout } from '../api/auth'
import AuthPage from '../pages/AuthPage'
import { AuthContext } from './useAuth'

export default function AuthGate({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let theme = 'dark'
    try {
      theme = localStorage.getItem('theme') || 'dark'
    } catch {
      // keep dark theme
    }
    document.documentElement.classList.toggle('dark', theme === 'dark')

    getMe()
      .then((me) => {
        setUser(me)
        setStatus('ready')
      })
      .catch((err) => setStatus(err.status === 401 ? 'ready' : 'offline'))
  }, [])

  async function signOut() {
    try {
      await logout()
      window.location.assign('/')
    } catch (err) {
      window.alert(err.message)
    }
  }

  if (status !== 'ready') {
    return (
      <div className="flex h-dvh items-center justify-center bg-white text-zinc-500 dark:bg-zinc-950">
        {status === 'loading'
          ? 'Loading...'
          : 'Backend is not running. Start it and refresh this page.'}
      </div>
    )
  }

  if (!user) return <AuthPage onLogin={setUser} />

  return (
    <AuthContext.Provider value={{ user, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
