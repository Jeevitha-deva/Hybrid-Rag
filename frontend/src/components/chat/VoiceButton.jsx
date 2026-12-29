import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'

export default function VoiceButton({ onText, onError }) {
  const [recording, setRecording] = useState(false)
  const ref = useRef(null)
  const wanted = useRef(false)

  useEffect(() => () => { wanted.current = false; ref.current?.abort() }, [])

  function toggle() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) return onError('Voice input is not supported in this browser. Use Chrome or Edge.')
    if (recording) {
      wanted.current = false
      return ref.current.stop()
    }
    const r = new Recognition()
    r.lang = 'en-IN'
    r.continuous = true
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim())
      }
    }
    r.onerror = (e) => {
      if (e.error === 'no-speech') return
      wanted.current = false
      if (e.error !== 'aborted') onError(`Voice input failed: ${e.error}`)
    }
    r.onend = () => {
      // Chrome can end by itself after silence, so start again until Stop is clicked
      if (wanted.current) r.start()
      else setRecording(false)
    }
    ref.current = r
    wanted.current = true
    onError('')
    r.start()
    setRecording(true)
  }

  return (
    <button type="button" onClick={toggle} aria-label={recording ? 'Stop recording' : 'Voice input'}
      className={`rounded-lg p-2 ${recording ? 'animate-pulse bg-red-600 text-white' : 'hover:bg-zinc-200 dark:hover:bg-zinc-800'}`}>
      {recording ? <Square size={20} /> : <Mic size={20} />}
    </button>
  )
}
