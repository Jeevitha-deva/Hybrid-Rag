import { useEffect, useState } from 'react'
import { Menu, Moon, Sun } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/sidebar/Sidebar'

function savedTheme() {
  try {
    return localStorage.getItem('theme') || 'dark'
  } catch {
    return 'dark'
  }
}

const isMobile = () => window.innerWidth < 768
const button = 'rounded-lg p-2 transition-colors hover:bg-zinc-200 dark:hover:bg-zinc-800'

export default function AppLayout() {
  const [open, setOpen] = useState(() => !isMobile())
  const [theme, setTheme] = useState(savedTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('theme', theme)
    } catch {
      // Theme still works if storage is blocked
    }
  }, [theme])

  return (
    <div className="flex h-dvh bg-white text-zinc-900 transition-colors duration-300 dark:bg-zinc-950 dark:text-zinc-100">
      <Sidebar open={open} onNavigate={() => isMobile() && setOpen(false)} />
      {open && (
        <div className="fixed inset-0 z-10 bg-black/50 md:hidden" onClick={() => setOpen(false)} />
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between p-3">
          <button onClick={() => setOpen(!open)} aria-label="Toggle sidebar" className={button}>
            <Menu size={20} />
          </button>
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme" title="Toggle theme" className={button}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
