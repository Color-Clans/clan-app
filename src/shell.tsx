import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Users, Trophy, ScrollText, CalendarClock, Lock, LockOpen, ShieldCheck } from 'lucide-react'
import { cn, Button, Dialog, Input, Label } from './ui'
import { SEASON_NAME, seasonStatus, countdown, SIGNUP_CLOSE, SEASON_START, ADMIN_PASSWORD } from './data'

/* ---- Admin context (client-side gate — fine for a demo, not real security) ---- */
type AdminState = {
  unlocked: boolean
  unlock: (password: string) => { ok: boolean; error?: string }
  lock: () => void
}

const AdminContext = createContext<AdminState>({
  unlocked: false,
  unlock: () => ({ ok: false, error: 'not ready' }),
  lock: () => {},
})

const STORAGE_KEY = 'tt-clan-season-admin'

export function AdminProvider({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false)

  useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY) === '1') setUnlocked(true)
  }, [])

  const unlock = useCallback((pw: string) => {
    if (pw === ADMIN_PASSWORD) {
      setUnlocked(true)
      sessionStorage.setItem(STORAGE_KEY, '1')
      return { ok: true }
    }
    return { ok: false, error: 'Wrong password.' }
  }, [])

  const lock = useCallback(() => {
    setUnlocked(false)
    sessionStorage.removeItem(STORAGE_KEY)
  }, [])

  return <AdminContext.Provider value={{ unlocked, unlock, lock }}>{children}</AdminContext.Provider>
}

export function useAdmin() {
  return useContext(AdminContext)
}

/* ---- Navigation bar ---- */
const links = [
  { to: '/', label: 'Leaderboard', icon: Trophy },
  { to: '/clans', label: 'Clans', icon: Users },
]

function seasonChip(): { label: string; tone: string; pulse: boolean } {
  const status = seasonStatus()
  const now = new Date()
  switch (status) {
    case 'pre':
      return { label: 'Sign-ups open 14 Dec', tone: 'bg-muted text-muted-foreground', pulse: false }
    case 'signups':
      return {
        label: `Sign-ups open · closes in ${countdown(SIGNUP_CLOSE, now)}`,
        tone: 'bg-green-500/15 text-green-700',
        pulse: true,
      }
    case 'interseason':
      return {
        label: `Season starts in ${countdown(SEASON_START, now)}`,
        tone: 'bg-amber-500/15 text-amber-700',
        pulse: true,
      }
    case 'live':
      return {
        label: `${SEASON_NAME} live · ends 20 Dec`,
        tone: 'bg-amber-500/15 text-amber-700',
        pulse: true,
      }
    default:
      return { label: 'Season ended', tone: 'bg-muted text-muted-foreground', pulse: false }
  }
}

export function NavBar() {
  const location = useLocation()
  const chip = seasonChip()
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <span
          className={cn(
            'flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold',
            chip.tone,
          )}
        >
          <CalendarClock className={cn('h-3.5 w-3.5', chip.pulse && 'tt-live-dot')} />
          {chip.label}
        </span>
        <nav className="flex items-center gap-1">
          {links.map(({ to, label, icon: Icon }) => {
            const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)
            return (
              <NavLink
                key={to}
                to={to}
                className={cn(
                  'tt-display flex items-center gap-1.5 rounded-md px-3 py-2 text-sm tracking-wide transition-colors',
                  active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </NavLink>
            )
          })}
          <Link
            to="/apply"
            className="ml-2 inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            <ScrollText className="h-4 w-4" />
            Sign up
          </Link>
        </nav>
      </div>
    </header>
  )
}

/* ---- Footer with the admin lock ---- */
export function Footer() {
  const { unlocked, unlock, lock } = useAdmin()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault()
    const res = unlock(password)
    if (res.ok) {
      setOpen(false)
      setPassword('')
    } else {
      setError(res.error ?? 'Wrong password.')
    }
  }

  return (
    <footer className="mt-4 border-t border-border bg-card/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-6">
        {unlocked ? (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="flex items-center gap-1.5 rounded-full bg-green-500/15 px-3 py-1 font-mono text-xs font-semibold text-green-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin mode active
            </span>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin">Open admin panel</Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={lock}>
              <Lock className="h-4 w-4" /> Lock again
            </Button>
          </div>
        ) : (
          <button
            onClick={() => setOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Admin login"
          >
            <Lock className="h-4 w-4" />
          </button>
        )}
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          TT Clan Season · 2027 Season · Jan 1 – Dec 20
        </p>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={
          <>
            <Lock className="h-4 w-4" /> Admin login
          </>
        }
        description="Unlock the admin panel to record 1v1 results and assign recruits to clans."
      >
        <form onSubmit={handleUnlock} className="space-y-4">
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="space-y-2">
            <Label htmlFor="adminPassword">Password</Label>
            <Input
              id="adminPassword"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
              autoFocus
            />
          </div>
          <Button type="submit" className="w-full" disabled={!password}>
            <LockOpen className="h-4 w-4" /> Unlock
          </Button>
        </form>
      </Dialog>
    </footer>
  )
}
