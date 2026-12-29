import { useEffect, useRef, useState } from 'react'
import EmojiPicker, { EmojiStyle, Theme } from 'emoji-picker-react'
import { Smile } from 'lucide-react'

export default function EmojiButton({ onPick }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'mousedown' && !box.current.contains(e.target))) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])

  return (
    <div ref={box}>
      <button type="button" aria-label="Emoji" onClick={() => setOpen(!open)}
        className="rounded-lg p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800">
        <Smile size={20} />
      </button>
      {open && (
        <div className="absolute bottom-full right-0 z-30 w-80 max-w-full">
          <EmojiPicker width="100%" height={350} lazyLoadEmojis emojiStyle={EmojiStyle.NATIVE}
            theme={document.documentElement.classList.contains('dark') ? Theme.DARK : Theme.LIGHT}
            onEmojiClick={(data) => onPick(data.emoji)} />
        </div>
      )}
    </div>
  )
}
