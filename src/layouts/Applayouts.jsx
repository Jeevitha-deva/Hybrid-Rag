import { useEffect, useState } from 'react'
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
    <div className="flex h-dvh bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Sidebar
        open={open}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        onNavigate={() => isMobile() && setOpen(false)}
      />
      {open && (
        <div
          className="fixed inset-0 z-10 bg-black/50 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="p-3">
          <button
            onClick={() => setOpen(!open)}
            aria-label="Toggle sidebar"
            className="rounded-lg px-3 py-1 text-xl hover:bg-zinc-200 dark:hover:bg-zinc-800"
          >
            ☰
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          <Outlet />
        </div>
      </main>
    </div>
  )
}