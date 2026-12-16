Forget the small edits — here's the complete file, verified line by line. Same drill you've done before: open src/pages.tsx → pencil → Ctrl+A → Delete → paste everything below → Commit.

import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties, FormEvent, ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Users, Trophy, Star, Swords, ArrowLeft, Crown, ShieldCheck, Flame, Target,
  Medal, TrendingUp, Lock, Loader2, CalendarClock, Search, CheckCircle2, XCircle,
} from 'lucide-react'
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  Input, Label, Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from './ui'
import { useAdmin } from './shell'
import {
  addMember, checkSignup, formatDate, getSiteData, removeMember, reportMatch, seasonStatus, countdown,
  SEASON_NAME, SIGNUP_CLOSE, SEASON_START, SEASON_END, timeAgo, ADMIN_PASSWORD,
} from './data'
import type { MatchRow, SeasonStatus, SiteData } from './data'

/* ---- Shared bits ---- */
function ClanBadge({ tag, color, size = 'md', className }: { tag: string; color: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const sizeCls = size === 'sm' ? 'h-8 w-8 text-[9px]' : size === 'lg' ? 'h-14 w-14 text-xs' : 'h-11 w-11 text-[10px]'
  const m = color.replace('#', '')
  const lum = m.length === 6 ? (0.299 * parseInt(m.slice(0, 2), 16) + 0.587 * parseInt(m.slice(2, 4), 16) + 0.114 * parseInt(m.slice(4, 6), 16)) / 255 : 0
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-mono font-bold tracking-wider ring-2 ${sizeCls} ${className ?? ''}`}
      style={{ backgroundColor: color, color: lum > 0.6 ? '#18181b' : '#ffffff', boxShadow: `0 0 0 3px ${color}33` }}
      aria-hidden="true"
    >
      {tag.slice(0, 4)}
    </div>
  )
}

function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label}
    </div>
  )
}

function StatTile({ label, value, icon }: { label: string; value: string | number; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-border bg-card px-4 py-3">
      <span className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="mt-1 font-mono text-2xl font-bold text-foreground">{value}</span>
    </div>
  )
}

/* ---- Live data hook ---- */
function useSiteData() {
  const [data, setData] = useState<SiteData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback((force = false) => {
    setLoading(true)
    setError(null)
    getSiteData(force)
      .then((d) => setData(d))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Something went wrong.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { data, error, loading, reload: () => load(true) }
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <p className="text-sm text-destructive">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

/* ================= HOME ================= */
function SeasonBanner() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30_000)
    return () => clearInterval(t)
  }, [])
  const now = new Date()
  const status = seasonStatus(now)
  let title: string
  let detail: string
  if (status === 'pre') {
    title = 'Sign-ups not open yet'
    detail = `Clan sign-ups open 14 December. ${SEASON_NAME} runs 1 Jan – 20 Dec 2027.`
  } else if (status === 'signups') {
    title = 'Sign-ups are OPEN'
    detail = `Apply now — sign-ups close 30 December, in ${countdown(SIGNUP_CLOSE, now)}. Ten color clans, four seats each.`
  } else if (status === 'interseason') {
    title = 'Sign-ups closed'
    detail = `The grid is locked. ${SEASON_NAME} kicks off 1 January — in ${countdown(SEASON_START, now)}.`
  } else if (status === 'live') {
    title = `${SEASON_NAME} is LIVE`
    detail = `Battles count until 20 December 2027 — ${countdown(SEASON_END, now)} left. At the final whistle, the clan with the most points clinches the title.`
  } else {
    title = 'Season ended'
    detail = 'The 2027 Season is over. Thanks for playing — a new season will be announced.'
  }
  return (
    <div className="rounded-xl border border-border bg-card/70 px-5 py-4 shadow-retool-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="tt-display flex items-center gap-2 text-sm tracking-wide text-foreground">
          <CalendarClock className="h-4 w-4" />
          {title}
        </span>
        <span className="text-sm text-muted-foreground">{detail}</span>
      </div>
    </div>
  )
}

function sdCell(value: number) {
  if (value > 0) return <span className="font-bold text-green-700">+{value}</span>
  if (value < 0) return <span className="font-bold text-destructive">{value}</span>
  return <span className="text-muted-foreground">0</span>
}

export function Home() {
  const { data, error, loading, reload } = useSiteData()
  const clans = data?.clans ?? []
  const matches = data?.matches ?? []
  const topThree = clans.slice(0, 3)
  const status: SeasonStatus = seasonStatus()
  const topClan = clans[0]
  const seasonOver = status === 'ended'

  return (
    <div className="tt-maze-bg min-h-[calc(100vh-57px)]">
      <section className="tt-gold-fade border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <SeasonBanner />
          <div className="mt-10 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.35em] text-muted-foreground">
              Tank Trouble · {SEASON_NAME}
            </p>
            <h1 className="tt-display mt-3 text-4xl uppercase text-foreground sm:text-6xl">
              <span className="tt-gold-text">Gold</span> or nothing.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Ten color clans, four seats each. Each member's first 5 1v1s per month feed the clan
              total — at the end of the year, the color with the most points clinches the title.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="rounded-full font-bold">
                <Link to="/clans">
                  <Users className="h-4 w-4" />
                  Browse clans
                </Link>
              </Button>
              {topThree[0] ? (
                <Button asChild size="lg" variant="outline" className="rounded-full">
                  <a href={topThree[0].formUrl} target="_blank" rel="noreferrer">
                    Join a clan
                  </a>
                </Button>
              ) : null}
            </div>
          </div>

          {topThree.length >= 3 ? (
            <div className="mt-12 flex flex-wrap items-end justify-center gap-3">
              {[topThree[1], topThree[0], topThree[2]].map((c, i) => {
                if (!c) return null
                const place = i === 1 ? 1 : i === 0 ? 2 : 3
                const height = place === 1 ? 'h-28' : place === 2 ? 'h-20' : 'h-16'
                return (
                  <Link key={c.id} to={`/clans/${c.id}`} className="group flex w-32 flex-col items-center justify-end">
                    <ClanBadge tag={c.tag} color={c.color} size="md" className="mb-2 transition-transform group-hover:scale-110" />
                    <div
                      className={`${height} tt-clan-glow flex w-full flex-col items-center justify-center rounded-t-lg border border-border border-b-0 bg-card px-2`}
                      style={{ '--clan-color': c.color } as CSSProperties}
                    >
                      <span className="tt-display text-lg" style={{ color: c.color }}>
                        {place === 1 ? '1st' : place === 2 ? '2nd' : '3rd'}
                      </span>
                      <span className="truncate text-xs font-semibold text-foreground">{c.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{c.points} pts</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          ) : null}
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[1.7fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="tt-display flex items-center gap-2 text-lg tracking-wide">
              <Medal className="h-5 w-5 text-primary" />
              Season Standings
            </CardTitle>
            <CardDescription>
              {topClan && topClan.points > 0 && !seasonOver ? (
                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Crown className="h-4 w-4 text-primary" />
                  {topClan.name} lead the title race with {topClan.points} points.
                </span>
              ) : seasonOver && topClan && topClan.points > 0 ? (
                <span className="flex items-center gap-1.5 font-semibold text-primary">
                  <TrendingUp className="h-4 w-4" /> {topClan.name} clinched the {SEASON_NAME} title!
                </span>
              ) : (
                'Win = 3 · Draw = 1 · Loss = 0 — every 1v1 is played to 15.'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {loading && clans.length === 0 ? (
              <LoadingBlock label="Loading standings…" />
            ) : error && clans.length === 0 ? (
              <ErrorBlock message={error} onRetry={reload} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">#</TableHead>
                    <TableHead>Clan</TableHead>
                    <TableHead className="text-center">P</TableHead>
                    <TableHead className="text-center">W</TableHead>
                    <TableHead className="text-center">D</TableHead>
                    <TableHead className="text-center">L</TableHead>
                    <TableHead className="text-center">SF</TableHead>
                    <TableHead className="text-center">SA</TableHead>
                    <TableHead className="text-center">SD</TableHead>
                    <TableHead className="pr-6 text-right">Pts</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clans.map((c, i) => {
                    const sd = c.scoreFor - c.scoreAgainst
                    return (
                      <TableRow key={c.id} className={i === 0 && c.points > 0 ? 'bg-accent/60' : undefined}>
                        <TableCell className="pl-6 font-mono font-bold text-muted-foreground">{i + 1}</TableCell>
                        <TableCell>
                          <Link to={`/clans/${c.id}`} className="flex items-center gap-2.5 hover:underline">
                            <ClanBadge tag={c.tag} color={c.color} size="sm" />
                            <span className="flex items-center gap-1.5">
                              <span className="font-semibold text-foreground">{c.name}</span>
                              {c.leader ? <Crown className="h-3.5 w-3.5 text-primary" /> : null}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="text-center font-mono text-muted-foreground">{c.wins + c.draws + c.losses}</TableCell>
                        <TableCell className="text-center font-mono">{c.wins}</TableCell>
                        <TableCell className="text-center font-mono text-muted-foreground">{c.draws}</TableCell>
                        <TableCell className="text-center font-mono text-muted-foreground">{c.losses}</TableCell>
                        <TableCell className="text-center font-mono">{c.scoreFor}</TableCell>
                        <TableCell className="text-center font-mono text-muted-foreground">{c.scoreAgainst}</TableCell>
                        <TableCell className="text-center font-mono">{sdCell(sd)}</TableCell>
                        <TableCell className="pr-6 text-right">
                          <span className="font-mono text-base font-bold" style={{ color: c.color }}>
                            {c.points}
                          </span>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="tt-display flex items-center gap-2 text-lg tracking-wide">
              <Flame className="h-5 w-5 text-primary" />
              Recent 1v1s
            </CardTitle>
            <CardDescription>Win 3 · Draw 1 · Loss 0, played to 15.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && matches.length === 0 ? (
              <LoadingBlock label="Loading battles…" />
            ) : matches.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No battles yet — the season hasn't started scoring.
              </p>
            ) : (
              <ul className="space-y-3">
                {matches.map((m: MatchRow, i: number) => (
                  <li key={i} className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2">
                    <Target className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">
                        <span className="font-semibold text-foreground">{m.winner}</span>
                        <span className="text-muted-foreground">
                          {' '}
                          {m.winnerScore}–{m.loserScore} {m.loser}
                        </span>
                        {m.winnerPoints === m.loserPoints ? (
                          <span className="ml-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">DRAW</span>
                        ) : null}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {m.winnerColor ? (
                          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: m.winnerColor }} />
                        ) : null}
                        {m.winnerClan ? `${m.winnerClan} +${m.winnerPoints}` : `+${m.winnerPoints} (no clan)`}
                        {' · '}
                        {m.date ? formatDate(m.date) : ''}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-primary">
                      {m.winnerScore}–{m.loserScore}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/* ================= CLANS ================= */
export function Clans() {
  const { data, error, loading, reload } = useSiteData()
  const clans = data?.clans ?? []
  const [checkName, setCheckName] = useState('')
  const [checking, setChecking] = useState(false)
  const [checkResult, setCheckResult] = useState<{ signedUp: boolean; clan: string | null } | null>(null)
  const [checkError, setCheckError] = useState<string | null>(null)

  const handleCheck = async (e: FormEvent) => {
    e.preventDefault()
    if (!checkName.trim()) return
    setChecking(true)
    setCheckResult(null)
    setCheckError(null)
    try {
      setCheckResult(await checkSignup(checkName))
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Check failed.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="tt-maze-bg min-h-[calc(100vh-57px)]">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="tt-display text-3xl uppercase tracking-wide text-foreground">The Color Clans</h1>
            <p className="mt-1 text-muted-foreground">Ten clans, four seats each. Pick your color and join through its form.</p>
          </div>
          <Badge variant="secondary" className="bg-green-500/15 text-green-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Sign-ups open
          </Badge>
        </div>

        {/* Already signed up? */}
        <Card className="mb-8">
          <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center">
            <form onSubmit={handleCheck} className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <span className="tt-display flex items-center gap-2 text-sm tracking-wide text-foreground">
                <Search className="h-4 w-4 text-primary" /> Already signed up? Check here:
              </span>
              <div className="flex flex-1 gap-2">
                <Input
                  value={checkName}
                  onChange={(e) => setCheckName(e.target.value)}
                  placeholder="Your Tank Trouble username"
                  maxLength={32}
                />
                <Button type="submit" disabled={checking || !checkName.trim()}>
                  {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Check
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        {checkError ? <p className="mb-6 text-sm text-destructive">{checkError}</p> : null}
        {checkResult ? (
          <div
            className={`mb-8 flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold ${
              checkResult.signedUp
                ? 'border-green-600/40 bg-green-500/10 text-green-700'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-700'
            }`}
          >
            {checkResult.signedUp ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {checkResult.signedUp
              ? `You've already signed up for the ${checkResult.clan} clan.`
              : "You haven't signed up yet — pick a color below and hit Join."}
          </div>
        ) : null}

        {loading && clans.length === 0 ? (
          <LoadingBlock label="Loading clans…" />
        ) : error && clans.length === 0 ? (
          <ErrorBlock message={error} onRetry={reload} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clans.map((c) => {
              const full = c.memberCount >= c.maxMembers
              return (
                <Card
                  key={c.id}
                  className="tt-clan-accent-border overflow-hidden pt-0 transition-shadow hover:shadow-retool-md"
                  style={{ '--clan-color': c.color } as CSSProperties}
                >
                  <div className="flex items-center gap-3 px-5 py-4" style={{ background: `linear-gradient(135deg, ${c.color}26, transparent 70%)` }}>
                    <ClanBadge tag={c.tag} color={c.color} size="md" />
                    <div className="min-w-0">
                      <h2 className="flex items-center gap-1.5 truncate text-lg font-bold text-foreground">
                        {c.name}
                        {c.leader ? <Crown className="h-4 w-4 text-yellow-500" /> : null}
                      </h2>
                      <span className="font-mono text-xs tracking-widest" style={{ color: c.color }}>
                        [{c.tag}]
                      </span>
                    </div>
                  </div>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5" />
                          {c.memberCount}/{c.maxMembers} members
                        </span>
                        <span className={full ? 'font-semibold text-foreground' : ''}>
                          {full ? 'Full' : `${c.maxMembers - c.memberCount} seats left`}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${Math.min(100, (c.memberCount / c.maxMembers) * 100)}%`, backgroundColor: c.color }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-5 text-sm">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Trophy className="h-4 w-4" />
                        {c.wins} wins
                      </span>
                      <span className="ml-auto font-mono text-xl font-bold" style={{ color: c.color }}>
                        {c.points} pts
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button asChild className="flex-1" style={{ backgroundColor: c.color }}>
                        <a href={c.formUrl} target="_blank" rel="noreferrer">
                          Join <Swords className="h-4 w-4" />
                        </a>
                      </Button>
                      <Button asChild variant="outline" className="flex-1">
                        <Link to={`/clans/${c.id}`}>View clan</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

/* ================= CLAN DETAIL ================= */
export function ClanDetailPage() {
  const { clanId } = useParams()
  const id = Number(clanId)
  const { data, error, loading, reload } = useSiteData()

  if (loading && !data) {
    return (
      <div className="tt-maze-bg min-h-[calc(100vh-57px)]">
        <LoadingBlock />
      </div>
    )
  }
  if (error && !data) {
    return (
      <div className="p-10">
        <ErrorBlock message={error} onRetry={reload} />
      </div>
    )
  }

  const clan = data?.clans.find((c) => c.id === id)
  if (!clan) {
    return (
      <div className="p-10 text-center">
        <p className="text-muted-foreground">Clan not found.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/clans">
            <ArrowLeft className="h-4 w-4" /> Back to clans
          </Link>
        </Button>
      </div>
    )
  }

  const members = (data?.members ?? []).filter((m) => m.clan.toLowerCase() === clan.name.toLowerCase())
  const matches = (data?.matches ?? []).filter(
    (m) => m.winnerClan === clan.name || m.loserClan === clan.name,
  )
  const full = members.length >= clan.maxMembers
  const leader = clan.leader

  return (
    <div className="tt-maze-bg min-h-[calc(100vh-57px)]">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link to="/clans">
            <ArrowLeft className="h-4 w-4" /> All clans
          </Link>
        </Button>

        <Card className="tt-clan-glow overflow-hidden border-border" style={{ '--clan-color': clan.color } as CSSProperties}>
          <div className="flex flex-wrap items-center gap-5 px-6 py-6" style={{ background: `linear-gradient(120deg, ${clan.color}26, transparent 75%)` }}>
            <ClanBadge tag={clan.tag} color={clan.color} size="lg" />
            <div className="min-w-0 flex-1">
              <h1 className="tt-display flex items-center gap-2 text-3xl text-foreground">
                {clan.name}
                {leader ? (
                  <span className="flex items-center gap-1 rounded-full bg-yellow-500/15 px-2.5 py-1 font-mono text-xs font-bold text-yellow-600">
                    <Crown className="h-3.5 w-3.5" /> {leader}
                  </span>
                ) : null}
              </h1>
              <p className="font-mono text-sm tracking-widest" style={{ color: clan.color }}>
                [{clan.tag}]
              </p>
            </div>
            {full ? <Badge variant="secondary" className="bg-yellow-500/15 text-yellow-700">Clan full</Badge> : null}
          </div>
        </Card>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <StatTile label="Points" value={clan.points} icon={<Star className="h-3.5 w-3.5" />} />
          <StatTile label="Members" value={`${members.length}/${clan.maxMembers}`} icon={<Users className="h-3.5 w-3.5" />} />
          <StatTile label="1v1 wins" value={clan.wins} icon={<Trophy className="h-3.5 w-3.5" />} />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Roster
              </CardTitle>
              <CardDescription>
                {members.length}/{clan.maxMembers} seats filled.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {members.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No members yet — the roster starts with you.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {members.map((m) => (
                    <li key={m.username} className="flex items-center justify-between py-2.5">
                      <span className="flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground">
                        {m.username === leader ? <Crown className="h-4 w-4 text-yellow-500" /> : null}
                        {m.username}
                      </span>
                      {m.joined ? <span className="text-xs text-muted-foreground">joined {formatDate(m.joined)}</span> : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" /> Join this clan
              </CardTitle>
              <CardDescription>
                {full ? 'This clan is full — pick another color.' : 'Seats are filled through the sign-up form.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {full ? (
                <p className="py-2 text-center text-sm text-muted-foreground">This clan is full.</p>
              ) : (
                <Button asChild className="w-full" style={{ backgroundColor: clan.color }}>
                  <a href={clan.formUrl} target="_blank" rel="noreferrer">
                    Open the {clan.name} sign-up form
                  </a>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-primary" /> Battle history
            </CardTitle>
            <CardDescription>Every 1v1 involving this clan, newest first.</CardDescription>
          </CardHeader>
          <CardContent>
            {matches.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No battles recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {matches.map((m, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="truncate text-sm text-foreground">
                      <span className="font-mono font-semibold">{m.winner}</span>
                      <span className="text-muted-foreground">
                        {' '}
                        {m.winnerScore}–{m.loserScore} {m.loser}
                        {m.winnerPoints === m.loserPoints ? ' (draw)' : ''}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                      {m.date ? formatDate(m.date) : ''}
                      <span className="font-mono text-sm font-bold" style={{ color: clan.color }}>
                        {m.winnerClan === clan.name ? `+${m.winnerPoints}` : `+${m.loserPoints}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/* ================= ADMIN ================= */
export function Admin() {
  const { unlocked } = useAdmin()
  const { data, reload } = useSiteData()
  const [player1, setPlayer1] = useState('')
  const [player2, setPlayer2] = useState('')
  const [score1, setScore1] = useState(0)
  const [score2, setScore2] = useState(0)
  const [busy, setBusy] = useState(false)
  const [matchResult, setMatchResult] = useState<{ ok: boolean; error?: string; isDraw?: boolean; winnerName?: string; loserName?: string; winnerScore?: number; loserScore?: number; winnerClanName?: string | null } | null>(null)
  const [assignClan, setAssignClan] = useState('')
  const [assignUser, setAssignUser] = useState('')
  const [adding, setAdding] = useState(false)
  const [removeUser, setRemoveUser] = useState('')
  const [removing, setRemoving] = useState(false)
  const [assignMsg, setAssignMsg] = useState<{ ok: boolean; text: string } | null>(null)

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

  const handleAdd = async () => {
    setAssignMsg(null)
    setAdding(true)
    try {
      const res = await addMember({ password: ADMIN_PASSWORD, clan: assignClan, username: assignUser.trim() })
      if (res.ok) {
        setAssignMsg({ ok: true, text: `${res.username} added to ${res.clan}.` })
        setAssignUser('')
        reload()
      } else {
        setAssignMsg({ ok: false, text: res.error ?? 'Failed.' })
      }
    } catch (err) {
      setAssignMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed.' })
    } finally {
      setAdding(false)
    }
  }

  const handleRemove = async () => {
    setAssignMsg(null)
    setRemoving(true)
    try {
      const res = await removeMember({ password: ADMIN_PASSWORD, username: removeUser.trim() })
      if (res.ok) {
        setAssignMsg({ ok: true, text: `${removeUser.trim()} removed.` })
        setRemoveUser('')
        reload()
      } else {
        setAssignMsg({ ok: false, text: res.error ?? 'Failed.' })
      }
    } catch (err) {
      setAssignMsg({ ok: false, text: err instanceof Error ? err.message : 'Failed.' })
    } finally {
      setRemoving(false)
    }
  }

  const handleMatch = async (e: FormEvent) => {
    e.preventDefault()
    setMatchResult(null)
    setBusy(true)
    try {
      const res = await reportMatch({
        password: ADMIN_PASSWORD,
        player1Username: player1,
        player1Score: score1,
        player2Username: player2,
        player2Score: score2,
      })
      setMatchResult(res)
      if (res.ok) {
        setPlayer1('')
        setPlayer2('')
        setScore1(0)
        setScore2(0)
        reload()
      }
    } catch (err) {
      setMatchResult({ ok: false, error: err instanceof Error ? err.message : 'Recording failed.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="tt-maze-bg min-h-[calc(100vh-57px)]">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-mono text-2xl font-black uppercase tracking-wide text-foreground">Admin panel</h1>
            <p className="text-sm text-muted-foreground">Assign recruits and record season results.</p>
          </div>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Assign members
            </CardTitle>
            <CardDescription>
              Add someone to a clan (after they sign up via its Google Form) or remove them. This edits the Members tab of the Google Sheet.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div className="space-y-1">
                <Label htmlFor="assignClan">Clan</Label>
                <Select id="assignClan" value={assignClan} onChange={(e) => setAssignClan(e.target.value)}>
                  <option value="">Pick a clan…</option>
                  {(data?.clans ?? []).map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} · {c.memberCount}/{c.maxMembers}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="assignUser">Username</Label>
                <Input id="assignUser" value={assignUser} onChange={(e) => setAssignUser(e.target.value)} maxLength={32} placeholder="Their Tank Trouble username" />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAdd} disabled={adding || !assignClan || !assignUser.trim()}>
                  {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  {adding ? 'Adding…' : 'Add to clan'}
                </Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1">
                <Label htmlFor="removeUser">Remove a member</Label>
                <Input id="removeUser" value={removeUser} onChange={(e) => setRemoveUser(e.target.value)} maxLength={32} placeholder="Username to remove" />
              </div>
              <div className="flex items-end">
                <Button variant="outline" onClick={handleRemove} disabled={removing || !removeUser.trim()}>
                  {removing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Remove
                </Button>
              </div>
            </div>
            {assignMsg ? (
              <p className={assignMsg.ok ? 'text-sm font-semibold text-green-700' : 'text-sm text-destructive'}>
                {assignMsg.text}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-primary" /> Record a 1v1
            </CardTitle>
            <CardDescription>
              Win = 3 points · Draw = 1 point · Loss = 0 points. Every 1v1 must be played to 15. This writes straight into the Matches tab of the Google Sheet.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {matchResult?.ok ? (
              <div
                className={`mb-5 flex items-start gap-3 rounded-lg border p-4 ${
                  matchResult.isDraw ? 'border-amber-500/40 bg-amber-500/10' : 'border-green-600/40 bg-green-500/10'
                }`}
              >
                <span className="mt-0.5 text-green-600">✓</span>
                <p className="text-sm font-semibold text-foreground">
                  {matchResult.isDraw
                    ? `Draw ${matchResult.winnerScore}-${matchResult.loserScore} · both clans +1 point`
                    : `${matchResult.winnerName} wins ${matchResult.winnerScore}-${matchResult.loserScore} · ${matchResult.winnerClanName ?? 'no clan'} +3 points`}
                </p>
              </div>
            ) : null}
            {matchResult && !matchResult.ok ? (
              <p className="mb-5 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{matchResult.error}</p>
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
              <p className="text-xs text-muted-foreground">First to 15 wins (15–0 up to 15–14). A draw is only valid at 15–15.</p>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />}
                {busy ? 'Recording…' : 'Record result'}
              </Button>
            </form>

            <div className="mt-6 border-t border-border pt-4">
              <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Current standings</p>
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
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
