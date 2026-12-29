import { useState } from 'react'
import { changePassword, updateProfile } from '../api/auth'
import { useAuth } from '../auth/useAuth'

const field = 'w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700'
const button = 'rounded-lg bg-blue-600 px-4 py-2 text-sm text-white'

export default function ProfilePage() {
  const { user } = useAuth()
  const [name, setName] = useState(user.name)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [show, setShow] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function run(event, action, after) {
    event.preventDefault()
    setMessage('')
    setError('')
    try {
      setMessage((await action()).message)
      after()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h2 className="text-2xl font-semibold">Profile</h2>
      <p className="text-sm text-zinc-500">{user.email}</p>
      {message && <p className="text-sm text-green-600">{message}</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}

      <form className="space-y-2" onSubmit={(e) => run(e, () => updateProfile(name), () => window.location.reload())}>
        <input className={field} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
        <button className={button}>Save name</button>
      </form>

      <form className="space-y-2" onSubmit={(e) => run(e, () => changePassword(current, next), () => { setCurrent(''); setNext('') })}>
        <h3 className="font-semibold">Change password</h3>
        <input className={field} type={show ? 'text' : 'password'} placeholder="Current password"
          value={current} onChange={(e) => setCurrent(e.target.value)} required minLength={8} />
        <input className={field} type={show ? 'text' : 'password'} placeholder="New password (min 8)"
          value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} />
        <label className="flex items-center gap-2 text-sm text-zinc-500">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show passwords
        </label>
        <button className={button}>Change password</button>
      </form>
    </div>
  )
}
