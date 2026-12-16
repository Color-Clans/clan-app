/* ---- Season constants ---- */
export const SEASON_NAME = '2027 Season'
export const SEASON_START = '2027-01-01T00:00:00Z'
export const SEASON_END = '2027-12-20T23:59:59Z'
export const SIGNUP_OPEN = '2026-12-14T00:00:00Z'
export const SIGNUP_CLOSE = '2026-12-30T23:59:59Z'
export const MONTHLY_MATCH_CAP = 5
export const ADMIN_PASSWORD = 'ANDREY3'

export type SeasonStatus = 'pre' | 'signups' | 'interseason' | 'live' | 'ended'

export function seasonStatus(now: Date = new Date()): SeasonStatus {
  if (now < new Date(SIGNUP_OPEN)) return 'pre'
  if (now <= new Date(SIGNUP_CLOSE)) return 'signups'
  if (now < new Date(SEASON_START)) return 'interseason'
  if (now <= new Date(SEASON_END)) return 'live'
  return 'ended'
}

export function signupsOpen(): boolean {
  return seasonStatus() === 'signups'
}

export function countdown(targetIso: string, now: Date = new Date()): string {
  const ms = new Date(targetIso).getTime() - now.getTime()
  if (ms <= 0) return 'now'
  const totalMinutes = Math.floor(ms / 60_000)
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function formatDate(iso: string | Date): string {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function timeAgo(iso: string | Date): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

/* ---- Types ---- */
export type Clan = {
  id: number
  name: string
  tag: string
  color: string
  description: string
  points: number
  created_at: string
  max_members: number
  leader_username: string | null
  wins: number
  draws: number
  losses: number
  score_for: number
  score_against: number
  formUrl: string
}

export type Member = { clan_id: number; username: string; joined_at: string }
export type Match = {
  id: number
  clan_id: number | null
  winner_username: string
  loser_username: string
  winner_score: number
  loser_score: number
  winner_points: number
  loser_points: number
  played_at: string
}
export type Vote = { clan_id: number; voter: string; candidate: string }
export type RecentMatch = Match & { clan_name: string | null; clan_color: string | null; clan_tag: string | null }
export type VoteTally = { candidate_username: string; votes: number }

/* ---- Data store (browser localStorage — replace with a real database later) ---- */
type DB = {
  clans: Clan[]
  members: Member[]
  matches: Match[]
  votes: Vote[]
}

const LS_KEY = 'tt-clan-season-db-v2'

function seed(): DB {
  const mk = (
    id: number,
    name: string,
    tag: string,
    color: string,
    formUrl: string,
    points: number,
    wins: number,
    draws: number,
    losses: number,
    sf: number,
    sa: number,
    leader: string | null,
    memberNames: string[],
  ): { clan: Clan; members: Member[] } => ({
    clan: {
      id,
      name,
      tag,
      color,
      description: '',
      points,
      created_at: '2026-12-15T10:00:00Z',
      max_members: 4,
      leader_username: leader,
      wins,
      draws,
      losses,
      score_for: sf,
      score_against: sa,
      formUrl,
    },
    members: memberNames.map((u, i) => ({
      clan_id: id,
      username: u,
      joined_at: `2027-01-0${(i % 9) + 1}T12:00:00Z`,
    })),
  })

  const parts = [
    mk(1, 'Red', 'RED', '#ef4444', 'https://forms.gle/2n9qgP2fcv8gRKu36', 34, 9, 4, 3, 118, 96, 'TankAce', ['TankAce', 'RedBaron', 'Scarlet']),
    mk(2, 'Blue', 'BLU', '#3b82f6', 'https://forms.gle/sdPyJqv4PkvrPpfF8', 31, 8, 4, 4, 110, 102, 'BlueSteel', ['BlueSteel', 'Cobalt', 'Ripple', 'Frost']),
    mk(3, 'Green', 'GRN', '#22c55e', 'https://forms.gle/7qTv2dWJHbMvER5Z7', 29, 7, 5, 4, 104, 99, null, ['Viper', 'Moss', 'Jade']),
    mk(4, 'Yellow', 'YLW', '#eab308', 'https://forms.gle/Um4wbredL4HFCFUu6', 27, 7, 3, 6, 98, 101, 'Sundriver', ['Sundriver', 'Honey', 'Topaz']),
    mk(5, 'Purple', 'PRP', '#a855f7', 'https://forms.gle/GkE8NoB9EJo2QjPS7', 24, 6, 3, 7, 92, 98, null, ['Nightshade', 'Ultra', 'Plum']),
    mk(6, 'Orange', 'ORG', '#f97316', 'https://forms.gle/63m3S3mTtPbFfhsR7', 21, 5, 3, 8, 88, 104, null, ['Ember', 'Blaze', 'Rust']),
    mk(7, 'Cyan', 'CYN', '#06b6d4', 'https://docs.google.com/forms/d/e/1FAIpQLSerrG--kkkPPl_h3iXWBNpjpfHorvVknbvmaAB4a0RE7zUFhw/viewform?usp=header', 18, 4, 3, 9, 80, 96, 'Tidecaller', ['Tidecaller', 'Lagoon']),
    mk(8, 'Pink', 'PNK', '#ec4899', 'https://forms.gle/eZ1erUE4LoWvHmpm7', 15, 3, 3, 10, 74, 99, null, ['Blossom', 'Bubble']),
    mk(9, 'White', 'WHT', '#e5e7eb', 'https://forms.gle/ficFtA8ihJDdSGqC9', 12, 2, 3, 11, 66, 98, null, ['Ghost', 'Frost', 'Pearl']),
    mk(10, 'Black', 'BLK', '#1e293b', 'https://forms.gle/GZcjvshAJScHtHcH9', 9, 1, 3, 12, 60, 102, null, ['Shade', 'Graphite']),
  ]

  const db: DB = { clans: [], members: [], matches: [], votes: [] }
  for (const p of parts) {
    db.clans.push(p.clan)
    db.members.push(...p.members)
  }
  db.matches = [
    { id: 1, clan_id: 1, winner_username: 'TankAce', loser_username: 'BlueSteel', winner_score: 15, loser_score: 9, winner_points: 3, loser_points: 0, played_at: new Date(Date.now() - 3600_000 * 5).toISOString() },
    { id: 2, clan_id: 2, winner_username: 'Frost', loser_username: 'Viper', winner_score: 15, loser_score: 12, winner_points: 3, loser_points: 0, played_at: new Date(Date.now() - 3600_000 * 9).toISOString() },
    { id: 3, clan_id: 2, winner_username: 'Cobalt', loser_username: 'Ripple', winner_score: 15, loser_score: 15, winner_points: 1, loser_points: 1, played_at: new Date(Date.now() - 3600_000 * 26).toISOString() },
    { id: 4, clan_id: 1, winner_username: 'RedBaron', loser_username: 'Sundriver', winner_score: 15, loser_score: 7, winner_points: 3, loser_points: 0, played_at: new Date(Date.now() - 3600_000 * 50).toISOString() },
  ]
  db.votes = [
    { clan_id: 2, voter: 'Cobalt', candidate: 'BlueSteel' },
    { clan_id: 2, voter: 'Ripple', candidate: 'BlueSteel' },
    { clan_id: 2, voter: 'Frost', candidate: 'Cobalt' },
  ]
  return db
}

function load(): DB {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return JSON.parse(raw) as DB
  } catch {
    /* ignore */
  }
  return seed()
}

function save(db: DB) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(db))
  } catch {
    /* ignore */
  }
}

const db = load()

function clanOf(id: number): Clan | undefined {
  return db.clans.find((c) => c.id === id)
}

export function getClans(): (Clan & { member_count: number })[] {
  return db.clans
    .map((c) => ({ ...c, member_count: db.members.filter((m) => m.clan_id === c.id).length }))
    .sort((a, b) => b.points - a.points)
}

export function getRecentMatches(): RecentMatch[] {
  return [...db.matches]
    .sort((a, b) => b.played_at.localeCompare(a.played_at))
    .map((m) => {
      const c = m.clan_id ? clanOf(m.clan_id) : undefined
      return { ...m, clan_name: c?.name ?? null, clan_color: c?.color ?? null, clan_tag: c?.tag ?? null }
    })
}

export type ClanDetailData = {
  clan: (Clan & { member_count: number }) | null
  members: Member[]
  matches: Match[]
  votes: VoteTally[]
}

export function getClanDetail(id: number): ClanDetailData {
  const c = clanOf(id)
  const clanId = c?.id ?? 0
  const members = db.members.filter((m) => m.clan_id === clanId)
  const matches = db.matches.filter((m) => m.clan_id === clanId)
  const rawVotes = db.votes.filter((v) => v.clan_id === clanId)
  const tally: VoteTally[] = []
  for (const v of rawVotes) {
    const t = tally.find((x) => x.candidate_username === v.candidate)
    if (t) t.votes += 1
    else tally.push({ candidate_username: v.candidate, votes: 1 })
  }
  tally.sort((a, b) => b.votes - a.votes)
  return { clan: c ? { ...c, member_count: members.length } : null, members, matches, votes: tally }
}

export function castLeaderVote(input: {
  clanId: number
  voterUsername: string
  candidateUsername: string
}): { ok: boolean; error?: string; crowned?: string | null; votesCast?: number; memberCount?: number } {
  const c = clanOf(input.clanId)
  if (!c) return { ok: false, error: 'Clan not found.' }
  const members = db.members.filter((m) => m.clan_id === c.id)
  if (!members.some((m) => m.username === input.voterUsername)) {
    return { ok: false, error: 'You are not on this roster.' }
  }
  if (input.voterUsername === input.candidateUsername) {
    return { ok: false, error: "You can't vote for yourself." }
  }
  db.votes = db.votes.filter((v) => !(v.clan_id === c.id && v.voter === input.voterUsername))
  db.votes.push({ clan_id: c.id, voter: input.voterUsername, candidate: input.candidateUsername })
  save(db)
  const cast = db.votes.filter((v) => v.clan_id === c.id).length
  let crowned: string | null = c.leader_username
  if (!crowned && members.length > 0 && cast >= members.length) {
    const tally: Record<string, number> = {}
    for (const v of db.votes.filter((x) => x.clan_id === c.id)) tally[v.candidate] = (tally[v.candidate] ?? 0) + 1
    const winner = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]
    if (winner) {
      crowned = winner[0]
      c.leader_username = crowned
      save(db)
    }
  }
  return { ok: true, crowned, votesCast: cast, memberCount: members.length }
}

export function reportMatch(input: {
  password: string
  player1Username: string
  player1Score: number
  player2Username: string
  player2Score: number
}): {
  ok: boolean
  error?: string
  isDraw?: boolean
  winnerName?: string
  loserName?: string
  winnerScore?: number
  loserScore?: number
  winnerClanName?: string | null
  loserClanName?: string | null
} {
  if (input.password !== ADMIN_PASSWORD) return { ok: false, error: 'Wrong password.' }
  const p1 = input.player1Username.trim()
  const p2 = input.player2Username.trim()
  if (!p1 || !p2 || p1.toLowerCase() === p2.toLowerCase()) return { ok: false, error: 'Enter two different players.' }
  const s1 = input.player1Score
  const s2 = input.player2Score
  if (s1 < 0 || s2 < 0 || s1 > 15 || s2 > 15) return { ok: false, error: 'Scores must be 0–15.' }
  const isDraw = s1 === 15 && s2 === 15
  if (!isDraw && s1 !== 15 && s2 !== 15) return { ok: false, error: 'Someone must reach 15 (or 15–15 for a draw).' }
  if (!isDraw && s1 === s2) return { ok: false, error: 'A draw is only valid at 15–15.' }

  const winnerName = s1 >= s2 ? p1 : p2
  const loserName = s1 >= s2 ? p2 : p1
  const winnerScore = Math.max(s1, s2)
  const loserScore = Math.min(s1, s2)
  const winnerMember = db.members.find((m) => m.username.toLowerCase() === winnerName.toLowerCase())
  const loserMember = db.members.find((m) => m.username.toLowerCase() === loserName.toLowerCase())
  const winnerClan = winnerMember ? clanOf(winnerMember.clan_id) : undefined
  const loserClan = loserMember ? clanOf(loserMember.clan_id) : undefined
  const winnerPts = isDraw ? 1 : 3
  const loserPts = isDraw ? 1 : 0

  if (winnerClan) {
    winnerClan.points += winnerPts
    if (isDraw) winnerClan.draws += 1
    else winnerClan.wins += 1
    winnerClan.score_for += winnerScore
    winnerClan.score_against += loserScore
  }
  if (loserClan) {
    if (isDraw) loserClan.points += 1
    else loserClan.losses += 1
    loserClan.score_for += loserScore
    loserClan.score_against += winnerScore
  }
  db.matches.push({
    id: db.matches.length + 1000,
    clan_id: winnerClan?.id ?? null,
    winner_username: winnerName,
    loser_username: loserName,
    winner_score: winnerScore,
    loser_score: loserScore,
    winner_points: winnerPts,
    loser_points: loserPts,
    played_at: new Date().toISOString(),
  })
  save(db)
  return {
    ok: true,
    isDraw,
    winnerName,
    loserName,
    winnerScore,
    loserScore,
    winnerClanName: winnerClan?.name ?? null,
    loserClanName: loserClan?.name ?? null,
  }
}
