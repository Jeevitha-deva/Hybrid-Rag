import { useState } from 'react'
import { forgotPassword, login, register, resetPassword } from '../api/auth'

const field =
  'w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700'

export default function AuthPage({ onLogin }) {
  const [token] = useState(() => new URLSearchParams(window.location.search).get('reset'))
  const [mode, setMode] = useState(token ? 'reset' : 'login')
  const [message, setMessage] = useState('')
  const isRegister = mode === 'register'
  const go = (next) => { setMode(next); setError(''); setMessage(''); setPassword('') }
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'forgot') {
        const result = await forgotPassword(email)
        setMessage(result.message + ' Check the backend terminal.')
        setBusy(false)
        return
      }
      if (mode === 'reset') {
        const result = await resetPassword(token, password)
        window.history.replaceState(null, '', '/')
        go('login')
        setMessage(result.message)
        setBusy(false)
        return
      }
      const user = isRegister
        ? await register(name, email, password)
        : await login(email, password)
      onLogin(user)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-white p-4 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <h1 className="text-center text-2xl font-semibold">
          {{ login: 'Log in', register: 'Create account', forgot: 'Forgot password', reset: 'New password' }[mode]}
        </h1>
        {isRegister && (
          <input className={field} placeholder="Name" required maxLength={60}
            value={name} onChange={(e) => setName(e.target.value)} />
        )}
        <input hidden={mode === 'reset'} className={field} type="email" placeholder="Email" required={mode !== 'reset'}
          value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== 'forgot' && <div className="relative">
          <input className={`${field} pr-16`} type={show ? 'text' : 'password'}
            placeholder="Password (min 8)" required minLength={8} maxLength={128}
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" onClick={() => setShow(!show)}
            className="absolute right-3 top-2 text-sm text-zinc-500">
            {show ? 'Hide' : 'Show'}
          </button>
        </div>}
        {mode === 'login' && (
          <button type="button" className="w-full text-sm text-zinc-500" onClick={() => go('forgot')}>
            Forgot password?
          </button>
        )}
        {message && <p className="text-sm text-green-600">{message}</p>}
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button disabled={busy}
          className="w-full rounded-lg bg-blue-600 py-2 text-white disabled:opacity-50">
          {busy ? 'Please wait...' : { login: 'Log in', register: 'Register', forgot: 'Get reset link', reset: 'Change password' }[mode]}
        </button>
        <button type="button" className="w-full text-sm text-blue-500"
          onClick={() => go(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'New user? Create account' : 'Back to Log in'}
        </button>
      </form>
    </div>
  )
}

