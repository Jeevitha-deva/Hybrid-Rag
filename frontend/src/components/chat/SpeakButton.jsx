import { useEffect, useState } from 'react'

export default function SpeakButton({ text }) {
  const [state, setState] = useState('idle')
  const synth = window.speechSynthesis

  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  if (!synth) return <span>Voice output not supported</span>

  function play() {
    synth.cancel()
    const parts = text.match(/[^.!?\n]+[.!?]*/g) || [text]
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part)
      u.onerror = () => setState('idle')
      if (i === parts.length - 1) u.onend = () => setState('idle')
      synth.speak(u)
    })
    setState('playing')
  }

  if (state === 'idle') return <button onClick={play}>Listen</button>
  return (
    <>
      <button onClick={() => {
        if (state === 'playing') { synth.pause(); setState('paused') }
        else { synth.resume(); setState('playing') }
      }}>
        {state === 'playing' ? 'Pause' : 'Resume'}
      </button>
      <button onClick={() => { synth.cancel(); setState('idle') }}>Stop voice</button>
    </>
  )
}
