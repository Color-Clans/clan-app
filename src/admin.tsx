import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Swords, ShieldCheck, Loader2, Lock } from 'lucide-react'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from './ui'
import { useAdmin } from './shell'
import { getSiteData, reportMatch, ADMIN_PASSWORD, timeAgo } from './data'
import type { SiteData } from './data'

export default function Admin() {
  const { unlocked } = useAdmin()
  const [data, setData] = useState<SiteData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [player1, setPlayer1] = useState('')
  const [player2, setPlayer2] = useState('')
  const [score1, setScore1] = useState(0)
  const [score2, setScore2] = useState(0)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  const load = () => {
    setLoadError(null)
    getSiteData(true)
      .then((d) => setData(d))
      .catch((err: unknown) => setLoadError(err instanceof Error ? err.message : 'Could not load data.'))
  }

  const handleMatch = async (e: FormEvent) => {
    e.preventDefault()
    setResult(null)
    setBusy(true)
    try {
      const res = await reportMatch({
        password: ADMIN_PASSWORD,
        player1Username: player1,
        player1Score: score1,
        player2Username: player2,
        player2Score: score2,
      })
      if (res.ok) {
        setResult({ ok: true, text: 'Match recorded — check the Matches tab.' })
        setPlayer1('')
        setPlayer2('')
        setScore1(0)
        setScore2(0)
        load()
      } else {
        setResult({ ok: false, text: res.error ?? 'Failed.' })
      }
    } catch (err) {
      setResult({ ok: false, text: err instanceof Error ? err.message : 'Recording failed.' })
    } finally {
      setBusy(false)
    }
  }

  if (!unlocked) {
    return (
      <div className="tt-maze-bg flex min-h-[calc(100vh-57px)] flex-col items-center justify-center gap-3 px-4 text-center">
        <Lock className="h-10 w-10 text-muted-foreground" />
        <h1 className="font-mono text-xl font-black uppercase tracking-wide text-foreground">Admin panel locked</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Use the lock button at the very bottom of any page to enter the admin password.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Back to leaderboard</Link>
        </Button>
      </div>
    )
  }

  const clans = data?.clans ?? []
  const matches = data?.matches ?? []

  return (
    <div className="tt-maze-bg min-h-[calc(100vh-57px)]">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-mono text-2xl font-black uppercase tracking-wide text-foreground">Admin panel</h1>
            <p className="text-sm text-muted-foreground">
              Record match results. Members are managed in the Apps Script (members: [...] lists).
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-primary" /> Record a 1v1
            </CardTitle>
            <CardDescription>
              Win = 3 points · Draw = 1 point · Loss = 0 points. Every 1v1 must be played to 15. Draws only at 15–15.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {result ? (
              <p className={result.ok ? 'mb-4 rounded-md border border-green-600/40 bg-green-500/10 px-3 py-2 text-sm font-semibold text-green-700' : 'mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive'}>
                {result.text}
              </p>
            ) : null}
            <form onSubmit={handleMatch} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr]">
                <div className="space-y-2">
                  <Label htmlFor="player1">Player 1</Label>
                  <Input id="player1" value={player1} onChange={(e) => setPlayer1(e.target.value)} maxLength={32} required />
                </div>
                <div className="hidden items-end pb-1 font-mono text-sm text-muted-foreground sm:flex">vs</div>
                <div className="space-y-2">
                  <Label htmlFor="player2">Player 2</Label>
                  <Input id="player2" value={player2} onChange={(e) => setPlayer2(e.target.value)} maxLength={32} required />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr]">
                <div className="space-y-2">
                  <Label htmlFor="score1">Player 1 score</Label>
                  <Input id="score1" type="number" min={0} max={15} value={score1 === 0 ? '' : score1} onChange={(e) => setScore1(e.target.value === '' ? 0 : Number(e.target.value))} required />
                </div>
                <div className="hidden items-end pb-1 font-mono text-sm text-muted-foreground sm:flex">—</div>
                <div className="space-y-2">
                  <Label htmlFor="score2">Player 2 score</Label>
                  <Input id="score2" type="number" min={0} max={15} value={score2 === 0 ? '' : score2} onChange={(e) => setScore2(e.target.value === '' ? 0 : Number(e.target.value))} required />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />}
                {busy ? 'Recording…' : 'Record result'}
              </Button>
            </form>

            <div className="mt-6 border-t border-border pt-4">
              <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Current standings</p>
              {loadError ? (
                <p className="text-sm text-destructive">{loadError}</p>
              ) : (
                <ul className="grid gap-1 sm:grid-cols-2">
                  {clans.map((c) => (
                    <li key={c.id} className="flex items-center gap-2 text-sm">
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="font-semibold text-foreground">{c.name}</span>
                      <span className="ml-auto font-mono text-muted-foreground">
                        {c.points} pts · {c.memberCount}/{c.maxMembers}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {matches.length > 0 ? (
              <ul className="mt-6 divide-y divide-border border-t border-border pt-2">
                {matches.slice(0, 5).map((m, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="truncate">
                      <span className="font-mono font-semibold text-foreground">{m.winner}</span>
                      <span className="text-muted-foreground">
                        {' '}
                        {m.winnerScore}–{m.loserScore} {m.loser}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{timeAgo(m.date)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
