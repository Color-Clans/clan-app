import { useEffect, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  Users, Trophy, Star, Check, X, Swords, ArrowLeft, Crown, ShieldCheck, ShieldAlert,
  Vote, Clock, Flame, Target, Medal, TrendingUp, ScrollText, Send, Search, Lock,
   Loader2, Copy, ExternalLink, CalendarClock,
} from 'lucide-react'
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  Checkbox, Input, Label, Select, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Textarea,
} from './ui'
import { useAdmin } from './shell'
import {
  applyToClan, adminAction, castLeaderVote, formatDate, getClanDetail, getClans,
  getPendingApplications, getRecentMatches, MIN_ACCOUNT_AGE_DAYS, MONTHLY_MATCH_CAP,
  reportMatch, seasonStatus, countdown, SEASON_NAME, SERVERS, signupsOpen, SIGNUP_CLOSE,
  SEASON_START, SEASON_END, SIGNUP_THREAD_URL, timeAgo, verifyPlayer,
} from './data'
import type { Clan, Profile, RecentMatch, SeasonStatus } from './data'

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

function StatTile({ label, value, icon }: { label: string; value: string | number; icon?: React.ReactNode }) {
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
  // Data lives in the local store — a tick forces a re-read after admin edits.
  const [, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30_000)
    return () => clearInterval(t)
  }, [])
  const clans = getClans()
  const matches = getRecentMatches()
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
              Ten color clans, four seats each, verified veterans only. Each member's first 5 1v1s
              per month feed the clan total — at the end of the year, the color with the most
              points clinches the title.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="rounded-full font-bold">
                <Link to="/clans">
                  <Users className="h-4 w-4" />
                  Browse clans
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full">
                <Link to="/apply">
                  <Swords className="h-4 w-4" />
                  Sign up for a clan
                </Link>
              </Button>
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
              {topClan && !seasonOver && status !== 'pre' ? (
                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Crown className="h-4 w-4 text-primary" />
                  {topClan.name} lead the title race with {topClan.points} points.
                </span>
              ) : seasonOver && topClan ? (
                <span className="flex items-center gap-1.5 font-semibold text-primary">
                  <TrendingUp className="h-4 w-4" /> {topClan.name} clinched the {SEASON_NAME} title!
                </span>
              ) : (
                'Win = 3 · Draw = 1 · Loss = 0 — every 1v1 is played to 15.'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-0">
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
                  const sd = c.score_for - c.score_against
                  return (
                    <TableRow key={c.id} className={i === 0 ? 'bg-accent/60' : undefined}>
                      <TableCell className="pl-6 font-mono font-bold text-muted-foreground">{i + 1}</TableCell>
                      <TableCell>
                        <Link to={`/clans/${c.id}`} className="flex items-center gap-2.5 hover:underline">
                          <ClanBadge tag={c.tag} color={c.color} size="sm" />
                          <span className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground">{c.name}</span>
                            {c.leader_username ? <Crown className="h-3.5 w-3.5 text-primary" /> : null}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-center font-mono text-muted-foreground">{c.wins + c.draws + c.losses}</TableCell>
                      <TableCell className="text-center font-mono">{c.wins}</TableCell>
                      <TableCell className="text-center font-mono text-muted-foreground">{c.draws}</TableCell>
                      <TableCell className="text-center font-mono text-muted-foreground">{c.losses}</TableCell>
                      <TableCell className="text-center font-mono">{c.score_for}</TableCell>
                      <TableCell className="text-center font-mono text-muted-foreground">{c.score_against}</TableCell>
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="tt-display flex items-center gap-2 text-lg tracking-wide">
              <Flame className="h-5 w-5 text-primary" />
              Recent 1v1s
            </CardTitle>
            <CardDescription>Recorded by the season admin. Win 3 · Draw 1 · Loss 0, played to 15.</CardDescription>
          </CardHeader>
          <CardContent>
            {matches.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No battles yet — the season hasn't started scoring.
              </p>
            ) : (
              <ul className="space-y-3">
                {matches.map((m: RecentMatch) => (
                  <li key={m.id} className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2">
                    <Target className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">
                        <span className="font-semibold text-foreground">{m.winner_username}</span>
                        <span className="text-muted-foreground">
                          {' '}
                          {m.winner_score}–{m.loser_score} {m.loser_username}
                        </span>
                        {m.winner_points === m.loser_points ? (
                          <span className="ml-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">DRAW</span>
                        ) : null}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {m.clan_color ? (
                          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: m.clan_color }} />
                        ) : null}
                        {m.clan_name ? `${m.clan_name} +${m.winner_points}` : `+${m.winner_points} (no clan)`}
                        {' · '}
                        {timeAgo(m.played_at)}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-primary">
                      {m.winner_score}–{m.loser_score}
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
  const clans = getClans()
  const signups = signupsOpen()
  return (
    <div className="tt-maze-bg min-h-[calc(100vh-57px)]">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="tt-display text-3xl uppercase tracking-wide text-foreground">The Color Clans</h1>
            <p className="mt-1 text-muted-foreground">
              Ten clans, four seats each. Verified veterans only — account must be 1+ years old.
            </p>
          </div>
          <Badge variant="secondary" className={signups ? 'bg-green-500/15 text-green-700' : ''}>
            {signups ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5" /> Sign-ups open until 30 Dec
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" /> Sign-ups closed
              </>
            )}
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clans.map((c) => {
            const full = c.member_count >= c.max_members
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
                      {c.leader_username ? <Crown className="h-4 w-4 text-yellow-500" /> : null}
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
                        {c.member_count}/{c.max_members} members
                      </span>
                      <span className={full ? 'font-semibold text-foreground' : ''}>
                        {full ? (c.leader_username ? 'Leader crowned' : 'Voting for leader') : `${c.max_members - c.member_count} seats left`}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.min(100, (c.member_count / c.max_members) * 100)}%`, backgroundColor: c.color }}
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
                    {signups && !full ? (
                      <Button asChild className="flex-1" style={{ backgroundColor: c.color }}>
                        <Link to={`/apply?clan=${c.id}`}>
                          Sign up <Swords className="h-4 w-4" />
                        </Link>
                      </Button>
                    ) : (
                      <Button className="flex-1 opacity-60" variant="secondary" disabled>
                        <Lock className="h-4 w-4" />
                        {full ? 'Full' : 'Sign-ups closed'}
                      </Button>
                    )}
                    <Button asChild variant="outline" className="flex-1">
                      <Link to={`/clans/${c.id}`}>View clan</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* ================= CLAN DETAIL ================= */
export function ClanDetailPage() {
  const { clanId } = useParams()
  const id = Number(clanId)
  const { unlocked } = useAdmin()
  const [notice, setNotice] = useState<string | null>(null)
  const [voter, setVoter] = useState('')
  const [candidate, setCandidate] = useState('')
  const [, setTick] = useState(0)
  const bump = () => setTick((n) => n + 1)

  const detail = getClanDetail(id, unlocked ? 'x' : null)
  if (!detail.clan) {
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

  const { clan, members, applications, matches, votes } = detail
  const full = members.length >= clan.max_members
  const leader = clan.leader_username
  const totalVoteCount = votes.reduce((sum, v) => sum + v.votes, 0)

  const handleVote = (e: FormEvent) => {
    e.preventDefault()
    setNotice(null)
    const res = castLeaderVote({ clanId: id, voterUsername: voter, candidateUsername: candidate })
    if (res.ok) {
      setNotice(
        res.crowned
          ? `All votes in — ${res.crowned} is crowned clan leader!`
          : `Vote recorded (${res.votesCast}/${res.memberCount} members have voted).`,
      )
      setVoter('')
      setCandidate('')
      bump()
    } else {
      setNotice(res.error ?? 'Vote failed.')
    }
  }

  const handleReview = (applicationId: number, action: 'assign' | 'reject') => {
    setNotice(null)
    const res = adminAction({ password: 'ANDREY3', applicationId, action, clanId: action === 'assign' ? id : undefined })
    setNotice(res.ok ? (res.action === 'assigned' ? `Assigned to ${res.clanName}.` : 'Application rejected.') : res.error ?? 'Failed.')
    bump()
  }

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
                [{clan.tag}] · founded {formatDate(clan.created_at)}
              </p>
              {clan.description ? <p className="mt-1 text-muted-foreground">{clan.description}</p> : null}
            </div>
            {full ? <Badge variant="secondary" className="bg-yellow-500/15 text-yellow-700">Clan full — leadership vote open</Badge> : null}
          </div>
        </Card>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <StatTile label="Points" value={clan.points} icon={<Star className="h-3.5 w-3.5" />} />
          <StatTile label="Members" value={`${members.length}/${clan.max_members}`} icon={<Users className="h-3.5 w-3.5" />} />
          <StatTile label="1v1 wins" value={clan.wins} icon={<Trophy className="h-3.5 w-3.5" />} />
        </div>

        {full ? (
          <Card className="mt-6 border-yellow-500/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Vote className="h-5 w-5 text-yellow-500" /> Leadership vote
              </CardTitle>
              <CardDescription>
                The clan is full — members elect a leader. {totalVoteCount}/{members.length} votes cast so far.
                {leader ? ' A leader has been crowned; further votes still count.' : ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                {votes.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">No votes cast yet.</p>
                ) : (
                  votes.map((v) => {
                    const share = totalVoteCount > 0 ? (v.votes / totalVoteCount) * 100 : 0
                    const isLeader = v.candidate_username === leader
                    return (
                      <div key={v.candidate_username}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-1.5 font-mono font-semibold text-foreground">
                            {isLeader ? <Crown className="h-4 w-4 text-yellow-500" /> : null}
                            {v.candidate_username}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {v.votes} vote{v.votes === 1 ? '' : 's'}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-yellow-500" style={{ width: `${share}%` }} />
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
              <form onSubmit={handleVote} className="space-y-3 self-start rounded-lg border border-border bg-background p-4">
                <p className="text-sm font-semibold text-foreground">Cast your vote</p>
                <div className="space-y-2">
                  <Label htmlFor="voter">I am (member)</Label>
                  <Select id="voter" value={voter} onChange={(e) => setVoter(e.target.value)}>
                    <option value="">Choose…</option>
                    {members.map((m) => (
                      <option key={m.username} value={m.username}>
                        {m.username}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="candidate">I vote for</Label>
                  <Select id="candidate" value={candidate} onChange={(e) => setCandidate(e.target.value)}>
                    <option value="">Choose…</option>
                    {members.map((m) => (
                      <option key={m.username} value={m.username}>
                        {m.username}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={!voter || !candidate || voter === candidate}>
                  <Vote className="h-4 w-4" /> Cast vote
                </Button>
                {voter && candidate && voter === candidate ? (
                  <p className="text-xs text-muted-foreground">You can't vote for yourself.</p>
                ) : null}
              </form>
            </CardContent>
          </Card>
        ) : null}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Roster
              </CardTitle>
              <CardDescription>
                {members.length}/{clan.max_members} seats filled.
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
                      <span className="text-xs text-muted-foreground">joined {formatDate(m.joined_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {unlocked ? (
            <Card>
              <CardHeader>
                <CardTitle>Applications</CardTitle>
                <CardDescription>Players waiting for verification in the Color Labs thread.</CardDescription>
              </CardHeader>
              <CardContent>
                {notice ? <p className="mb-3 text-sm text-primary">{notice}</p> : null}
                {applications.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No applications yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {applications.map((a) => (
                      <li key={a.id} className="rounded-lg border border-border bg-background p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-semibold text-foreground">{a.username}</span>
                          {a.status === 'pending' ? (
                            <div className="flex gap-2">
                              <Button size="sm" className="h-8 px-2" onClick={() => handleReview(a.id, 'assign')}>
                                <Check className="h-4 w-4" /> Assign here
                              </Button>
                              <Button size="sm" variant="outline" className="h-8 px-2 text-destructive hover:text-destructive" onClick={() => handleReview(a.id, 'reject')}>
                                <X className="h-4 w-4" /> Reject
                              </Button>
                            </div>
                          ) : (
                            <Badge variant="secondary" className={a.status === 'assigned' ? 'bg-green-500/15 text-green-700' : 'bg-red-500/10 text-red-700'}>
                              {a.status}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          {a.leader_interest ? (
                            <span className="flex items-center gap-1 font-semibold text-primary">
                              <Crown className="h-3 w-3" /> Leader candidate
                            </span>
                          ) : null}
                          {a.main_server ? <span className="rounded-full bg-muted px-2 py-0.5 font-mono">{a.main_server}</span> : null}
                          <span>
                            {a.rank_name} · Level {a.level}
                          </span>
                          <span>· applied {timeAgo(a.created_at)}</span>
                        </p>
                        {a.message ? <p className="mt-2 text-sm text-muted-foreground">“{a.message}”</p> : null}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-primary" /> Battle history
            </CardTitle>
            <CardDescription>Every 1v1 this clan has won, newest first.</CardDescription>
          </CardHeader>
          <CardContent>
            {matches.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No wins recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {matches.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="truncate text-sm text-foreground">
                      <span className="font-mono font-semibold">{m.winner_username}</span>
                      <span className="text-muted-foreground">
                        {' '}
                        {m.winner_score}–{m.loser_score} {m.loser_username}
                        {m.winner_points === m.loser_points ? ' (draw)' : ''}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                      {timeAgo(m.played_at)}
                      <span className="font-mono text-sm font-bold" style={{ color: clan.color }}>
                        +{m.winner_points}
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

/* ================= APPLY ================= */
export function Apply() {
  const [searchParams, setSearchParams] = useSearchParams()
  const clans = getClans()
  const [clanId, setClanId] = useState('')
  const [usernameInput, setUsernameInput] = useState('')
  const [message, setMessage] = useState('')
  const [leaderInterest, setLeaderInterest] = useState(false)
  const [mainServer, setMainServer] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [verifyError, setVerifyError] = useState<string | null>(null)
  const [result, setResult] = useState<{ ok: boolean; error?: string; clanName?: string } | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const preselect = searchParams.get('clan')
    if (preselect) setClanId(preselect)
    else if (clans.length > 0) setClanId(String(clans[0]!.id))
  }, [searchParams, clans])

  const signups = signupsOpen()
  const eligible = Boolean(profile)

  const handleVerify = (e: FormEvent) => {
    e.preventDefault()
    if (!usernameInput.trim()) return
    setVerifying(true)
    setVerifyError(null)
    setResult(null)
    setTimeout(() => {
      const res = verifyPlayer(usernameInput.trim())
      setVerifying(false)
      if (res.ok && res.profile) setProfile(res.profile)
      else setVerifyError(res.error ?? 'Verification failed.')
    }, 600)
  }

  const resetVerification = () => {
    setProfile(null)
    setUsernameInput('')
    setResult(null)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setResult(null)
    setResult(applyToClan({ clanId: Number(clanId), username: profile.username, message, leaderInterest, mainServer }))
  }

  const forumPost = `${profile?.username ?? ''} - confirmed`

  if (result?.ok) {
    return (
      <div className="tt-maze-bg flex min-h-[calc(100vh-57px)] items-center justify-center px-4">
        <Card className="max-w-md">
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/15">
              <Clock className="h-7 w-7 text-amber-600" />
            </span>
            <h1 className="text-2xl font-bold text-foreground">Pending verification</h1>
            <p className="text-muted-foreground">
              Applied for <span className="font-semibold text-foreground">{result.clanName}</span> as{' '}
              <span className="font-mono font-semibold text-foreground">{profile?.username}</span>.
            </p>
            <div className="w-full rounded-lg border border-border bg-background p-4 text-left">
              <p className="text-sm font-semibold text-foreground">One last step:</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Post exactly this in the{' '}
                <a href={SIGNUP_THREAD_URL} target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-2">
                  sign-up thread
                </a>{' '}
                on the Tank Trouble forum:
              </p>
              <div className="mt-2 flex items-center gap-2 rounded-md border border-border bg-muted/60 px-3 py-2">
                <code className="min-w-0 flex-1 truncate font-mono text-sm font-bold text-foreground">{forumPost}</code>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(forumPost)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 2000)
                    } catch {
                      setCopied(false)
                    }
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <a href={SIGNUP_THREAD_URL} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                <ExternalLink className="h-3 w-3" /> Open the thread
              </a>
            </div>
            <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-700">
              Pending verification — come back later to see the results! !Warning! you might not be assigned to the color you applied for.
            </p>
            <Button asChild variant="outline">
              <Link to="/clans">Back to all clans</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const selected = clans.find((c) => String(c.id) === clanId)

  return (
    <div className="tt-maze-bg min-h-[calc(100vh-57px)]">
      <div className="mx-auto max-w-xl px-4 py-10">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ScrollText className="h-6 w-6" />
          </span>
          <h1 className="tt-display mt-3 text-2xl uppercase tracking-wide text-foreground">Sign up for a clan</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {SEASON_NAME} · every recruit is verified before applying.
          </p>
        </div>

        {!signups ? (
          <Card className="border-amber-500/40">
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <Lock className="h-10 w-10 text-amber-500" />
              <h2 className="text-lg font-bold text-foreground">Sign-ups are closed</h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                Clan sign-ups are only open 14–30 December. Once every clan is full, members vote for a leader and the season begins 1 January.
              </p>
              <Button asChild variant="outline" className="mt-2">
                <Link to="/clans">Browse the clans</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="tt-display tracking-wide">Verify your tank</CardTitle>
              <CardDescription>
                Type your Tank Trouble username — we check your profile and confirm your account is at least{' '}
                {MIN_ACCOUNT_AGE_DAYS / 365} year old.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {!eligible ? (
                <form onSubmit={handleVerify} className="space-y-3">
                  {verifyError ? (
                    <p className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      {verifyError}
                    </p>
                  ) : null}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input className="pl-9" value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)} maxLength={32} required />
                    </div>
                    <Button type="submit" disabled={verifying || !usernameInput.trim()}>
                      {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                      {verifying ? 'Checking…' : 'Verify'}
                    </Button>
                  </div>
                </form>
              ) : null}

              {profile ? (
                <div className="tt-dossier rounded-lg border-2 border-dashed border-border bg-card p-4">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-muted text-4xl ring-2 ring-primary shadow-retool-md">
                        🛡️
                      </div>
                      <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">Tank ID photo</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-mono text-lg font-bold text-foreground">{profile.username}</h3>
                        <span className="tt-stamp rounded border-2 border-green-600/60 px-1.5 py-0.5 text-[10px] font-black uppercase text-green-600">Verified</span>
                      </div>
                      <p className="font-mono text-xs text-muted-foreground">
                        #{profile.playerId} · Level {profile.level} ({profile.xp} XP) · {profile.rankName}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Account created <span className="font-semibold text-foreground">{profile.createdRaw}</span> · {profile.ageDays} days old
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-border pt-3">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-green-700">
                      <ShieldCheck className="h-4 w-4" /> Account age check passed — eligible to enlist
                    </span>
                    <Button variant="ghost" size="sm" onClick={resetVerification}>
                      Not you?
                    </Button>
                  </div>
                </div>
              ) : null}

              {eligible && profile ? (
                <form onSubmit={handleSubmit} className="space-y-5 border-t border-border pt-5">
                  <p className="tt-display text-sm tracking-wide text-foreground">Step 2 · Choose your color</p>
                  {result && !result.ok ? (
                    <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{result.error}</p>
                  ) : null}
                  <div className="space-y-2">
                    <Label htmlFor="clan">Clan</Label>
                    <Select
                      id="clan"
                      value={clanId}
                      onChange={(e) => {
                        setClanId(e.target.value)
                        setSearchParams({ clan: e.target.value }, { replace: true })
                      }}
                    >
                      {clans.map((c) => (
                        <option key={c.id} value={String(c.id)} disabled={c.member_count >= c.max_members}>
                          {c.name} · {c.member_count}/{c.max_members}
                          {c.member_count >= c.max_members ? ' (full)' : ''}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">Anything else the clan should know? (optional)</Label>
                    <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} rows={2} maxLength={300} />
                  </div>

                  <div className="space-y-3 rounded-lg border border-border bg-background p-4">
                    <p className="tt-display text-sm tracking-wide text-foreground">Step 3 · Your commitments</p>
                    <label htmlFor="leaderInterest" className="flex cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2.5 transition-colors hover:bg-accent">
                      <Checkbox id="leaderInterest" checked={leaderInterest} onChange={(e) => setLeaderInterest(e.target.checked)} />
                      <span className="text-sm text-foreground">
                        I want to sign up as a <span className="font-bold">clan leader</span> candidate
                        <span className="block text-xs text-muted-foreground">Your name goes into the leadership vote once the clan fills up.</span>
                      </span>
                      <Crown className="ml-auto h-4 w-4 text-primary" />
                    </label>

                    <div>
                      <p className="mb-2 text-sm font-semibold text-foreground">My main server *</p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {SERVERS.map((s) => (
                          <label key={s} className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 py-2 transition-colors hover:bg-accent">
                            <Checkbox checked={mainServer === s} onChange={(e) => setMainServer(e.target.checked ? s : '')} aria-label={`Main server ${s}`} />
                            <span className="text-sm text-foreground">{s}</span>
                          </label>
                        ))}
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Pick the one server you play on most — clans use it to schedule battles.
                      </p>
                    </div>
                  </div>

                  {selected ? (
                    <div className="flex items-center gap-3 rounded-lg border border-border p-3" style={{ background: `linear-gradient(120deg, ${selected.color}1f, transparent 70%)` }}>
                      <ClanBadge tag={selected.tag} color={selected.color} size="sm" />
                      <p className="text-sm text-muted-foreground">
                        Applying as <span className="font-mono font-semibold text-foreground">{profile.username}</span> to{' '}
                        <span className="font-semibold text-foreground">{selected.name}</span>.
                      </p>
                    </div>
                  ) : null}

                  <Button type="submit" className="w-full" disabled={!clanId || !mainServer}>
                    <Send className="h-4 w-4" /> Submit application
                  </Button>
                </form>
              ) : null}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

/* ================= ADMIN ================= */
export function Admin() {
  const { unlocked } = useAdmin()
  const [assignTo, setAssignTo] = useState<Record<number, string>>({})
  const [feedback, setFeedback] = useState<string | null>(null)
  const [player1, setPlayer1] = useState('')
  const [player2, setPlayer2] = useState('')
  const [score1, setScore1] = useState(0)
  const [score2, setScore2] = useState(0)
  const [matchResult, setMatchResult] = useState<ReturnType<typeof reportMatch> | null>(null)
  const [, setTick] = useState(0)
  const bump = () => setTick((n) => n + 1)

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

  const clans = getClans()
  const pending = getPendingApplications('ANDREY3')
  const matches = getRecentMatches()
  const openClans = clans.filter((c) => c.member_count < c.max_members)

  const handleAssign = (applicationId: number, chosenClanId: number | undefined, act: 'assign' | 'reject') => {
    setFeedback(null)
    if (act === 'assign' && !chosenClanId) {
      setFeedback('Pick a clan first.')
      return
    }
    const res = adminAction({ password: 'ANDREY3', applicationId, action: act, clanId: chosenClanId })
    if (res.ok) {
      setFeedback(res.action === 'assigned' ? `Assigned to ${res.clanName}.` : 'Application rejected.')
      setAssignTo((prev) => {
        const next = { ...prev }
        delete next[applicationId]
        return next
      })
    } else {
      setFeedback(res.error ?? 'Action failed.')
    }
    bump()
  }

  const handleMatch = (e: FormEvent) => {
    e.preventDefault()
    setMatchResult(null)
    const res = reportMatch({ password: 'ANDREY3', player1Username: player1, player1Score: score1, player2Username: player2, player2Score: score2 })
    setMatchResult(res)
    if (res.ok) {
      setPlayer1('')
      setPlayer2('')
      setScore1(0)
      setScore2(0)
    }
    bump()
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
            <p className="text-sm text-muted-foreground">Verify recruits and record season results.</p>
          </div>
        </div>

        {feedback ? (
          <p className="mb-6 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm text-foreground">{feedback}</p>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Verify &amp; assign recruits
            </CardTitle>
            <CardDescription>
              Check who posted “(username) - confirmed” in the{' '}
              <a href={SIGNUP_THREAD_URL} target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-2">
                sign-up thread <ExternalLink className="inline h-3 w-3" />
              </a>
              , then assign them to any clan with a free seat.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pending.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No players waiting for verification.</p>
            ) : (
              <ul className="space-y-4">
                {pending.map((a) => (
                  <li key={a.id} className="rounded-lg border border-border bg-background p-4">
                    <div className="flex flex-wrap items-start gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2">
                          <span className="font-mono text-base font-bold text-foreground">{a.username}</span>
                          <Badge variant="secondary" className="bg-green-500/15 text-green-700">
                            Verified
                          </Badge>
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: a.applied_clan_color ?? 'transparent' }} />
                          Applied for <span className="font-semibold text-foreground">{a.applied_clan_name}</span>
                          {a.leader_interest ? (
                            <Badge variant="secondary" className="bg-amber-500/15 text-amber-700">
                              Leader candidate
                            </Badge>
                          ) : null}
                          {a.main_server ? <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs">{a.main_server}</span> : null}
                        </p>
                        {a.message ? <p className="mt-1 text-xs text-muted-foreground">“{a.message}”</p> : null}
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <Select className="w-44" value={assignTo[a.id] ?? ''} onChange={(e) => setAssignTo((prev) => ({ ...prev, [a.id]: e.target.value }))}>
                            <option value="">Assign to…</option>
                            {clans.map((c) => (
                              <option key={c.id} value={String(c.id)} disabled={c.member_count >= c.max_members}>
                                {c.name} · {c.member_count}/{c.max_members}
                              </option>
                            ))}
                          </Select>
                          <Button size="sm" onClick={() => handleAssign(a.id, Number(assignTo[a.id]), 'assign')}>
                            <Check className="h-4 w-4" /> Assign
                          </Button>
                        </div>
                        <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => handleAssign(a.id, undefined, 'reject')}>
                          <X className="h-4 w-4" /> Reject
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {openClans.length === 0 && pending.length > 0 ? (
              <p className="mt-3 flex items-center gap-1.5 text-xs text-amber-600">
                <ShieldAlert className="h-3.5 w-3.5" /> Every clan is full — assignments will fail until a seat frees up.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-primary" /> Record a 1v1
            </CardTitle>
            <CardDescription>
              Win = 3 points · Draw = 1 point · Loss = 0 points. Every 1v1 must be played to 15. Monthly cap: {MONTHLY_MATCH_CAP} counted 1v1s per player.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {matchResult?.ok ? (
              <div
                className={`mb-5 flex items-start gap-3 rounded-lg border p-4 ${
                  matchResult.isDraw ? 'border-amber-500/40 bg-amber-500/10' : 'border-green-600/40 bg-green-500/10'
                }`}
              >
                <Check className={`mt-0.5 h-5 w-5 shrink-0 ${matchResult.isDraw ? 'text-amber-600' : 'text-green-600'}`} />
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
              <Button type="submit" className="w-full">
                <Swords className="h-4 w-4" /> Record result
              </Button>
            </form>

            {matches.length > 0 ? (
              <ul className="mt-6 divide-y divide-border border-t border-border pt-2">
                {matches.slice(0, 5).map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="truncate">
                      <span className="font-mono font-semibold text-foreground">{m.winner_username}</span>
                      <span className="text-muted-foreground">
                        {' '}
                        {m.winner_score}–{m.loser_score} {m.loser_username}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{timeAgo(m.played_at)}</span>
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
