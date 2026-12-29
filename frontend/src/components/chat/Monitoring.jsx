import { useEffect, useState } from 'react'

export default function Monitoring() {
  const [data, setData] = useState(null)

  useEffect(() => {
    fetch('/api/metrics')
      .then((res) => (res.ok ? res.json() : null))
      .then(setData)
      .catch(() => setData(null))
  }, [])

  if (!data) return <p className="mb-4 text-sm text-zinc-500">Monitoring data is not available.</p>

  const cards = [
    ['Questions asked', data.questions],
    ['Avg response time', `${(data.avg_ms / 1000).toFixed(1)} s`],
    ['No evidence', data.abstained],
    ['Helpful / Not', `${data.helpful} / ${data.not_helpful}`],
  ]

  return (
    <div className="mb-6">
      <h2 className="mb-2 text-xl font-semibold">Performance Monitoring</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-zinc-300 p-3 dark:border-zinc-700">
            <p className="text-xs text-zinc-500">{label}</p>
            <p className="text-lg font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
