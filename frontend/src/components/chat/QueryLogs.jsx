import { useEffect, useState } from 'react'

export default function QueryLogs() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/metrics/history')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setData)
      .catch(() => setError('Could not load query logs.'))
  }, [])

  if (error) return <p className="mb-4 text-sm text-red-500">{error}</p>
  if (!data) return null

  return (
    <div className="mb-6 text-sm">
      <p className="mb-2">Gemini tokens used by chat: <b>{data.total_tokens}</b></p>
      <details className="mb-2">
        <summary className="cursor-pointer font-semibold">Query logs ({data.queries.length})</summary>
        {data.queries.map((q) => (
          <p key={q.id} className="border-b border-zinc-200 py-1 dark:border-zinc-800">
            {q.question} - {(q.latency_ms / 1000).toFixed(1)} s - {q.tokens} tokens{q.abstained ? ' - no evidence' : ''}
          </p>
        ))}
      </details>
      <details>
        <summary className="cursor-pointer font-semibold">Errors ({data.errors.length})</summary>
        {data.errors.length === 0 && <p className="text-zinc-500">No errors logged.</p>}
        {data.errors.map((e) => (
          <p key={e.id} className="break-words py-1 text-red-500">{e.created_at} UTC - {e.message}</p>
        ))}
      </details>
    </div>
  )
}

