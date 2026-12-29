import { useState } from 'react'

export default function Feedback({ logId, latency }) {
  const [rating, setRating] = useState(0)
  const [error, setError] = useState('')

  async function rate(value) {
    setError('')
    try {
      const res = await fetch(`/api/metrics/${logId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: value }),
      })
      if (!res.ok) throw new Error()
      setRating(value)
    } catch {
      setError('Could not save feedback.')
    }
  }

  const style = (value) =>
    `rounded-md border px-2 py-1 ${rating === value ? 'border-blue-500 text-blue-500' : 'border-zinc-300 dark:border-zinc-700'}`

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
      <span>{(latency / 1000).toFixed(1)} s</span>
      <button type="button" onClick={() => rate(1)} className={style(1)}>Helpful</button>
      <button type="button" onClick={() => rate(-1)} className={style(-1)}>Not helpful</button>
      {error && <span className="text-red-500">{error}</span>}
    </div>
  )
}
