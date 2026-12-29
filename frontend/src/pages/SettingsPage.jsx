import { useEffect, useState } from 'react'

const field = 'w-32 rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700'

export default function SettingsPage() {
  const [size, setSize] = useState('')
  const [overlap, setOverlap] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then((data) => {
        setSize(data.size)
        setOverlap(data.overlap)
      })
      .catch(() => setError('Could not load settings.'))
  }, [])

  async function save(event) {
    event.preventDefault()
    setMessage('')
    setError('')
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ size: Number(size), overlap: Number(overlap) }),
      })
      if (!res.ok) throw new Error()
      setMessage('Saved. Applies to documents you upload from now on.')
    } catch {
      setError('Could not save. Overlap must be smaller than chunk size.')
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl p-4">
      <h1 className="text-xl font-semibold">Settings</h1>
      <p className="mb-4 text-sm text-zinc-500">How documents are split into chunks.</p>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm">
          Chunk size (words, 50 to 350)
          <input type="number" required min="50" max="350" value={size} onChange={(e) => setSize(e.target.value)} className={`${field} mt-1 block`} />
        </label>
        <label className="block text-sm">
          Overlap (words, 0 to 100)
          <input type="number" required min="0" max="100" value={overlap} onChange={(e) => setOverlap(e.target.value)} className={`${field} mt-1 block`} />
        </label>
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">Save</button>
      </form>
      {message && <p className="mt-3 text-sm text-green-500">{message}</p>}
      {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
      <p className="mt-4 text-xs text-zinc-500">To apply new values to an old file, delete it and upload it again.</p>
    </div>
  )
}
