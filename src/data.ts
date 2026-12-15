/* ---- Season constants ---- */
export const SEASON_NAME = '2027 Season'
export const SEASON_START = '2027-01-01T00:00:00Z'
export const SEASON_END = '2027-12-20T23:59:59Z'
export const SIGNUP_OPEN = '2026-12-14T00:00:00Z'
export const SIGNUP_CLOSE = '2026-12-30T23:59:59Z'
export const MIN_ACCOUNT_AGE_DAYS = 365
export const MONTHLY_MATCH_CAP = 5
export const SIGNUP_THREAD_URL = 'https://tanktrouble.com/forum?threadId=476177&id=0'
export const SERVERS = ['Newark', 'London', 'Singapore', 'Atlanta', 'Dallas', 'Fremont', 'Sydney']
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
}

export type Member = { clan_id: number; username: string; joined_at: string }
export type Application = {
  id: number
  username: string
  account_created: string
  message: string
  status: 'pending' | 'assigned' | 'rejected'
  created_at: string
  rank_name: string
  level: number
  leader_interest: boolean
  main_server: string
  applied_clan_id: number
}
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

const IRONVAULT_ORIGIN = 'https://vercel.app'

const RANKS = [
  { rank: 10000, title: 'Mad Scientist' },
  { rank: 5000, title: 'Grand Marshal' },
  { rank: 2500, title: 'Field Marshal' },
  { rank: 1250, title: 'General' },
  { rank: 600, title: 'Brigadier' },
  { rank: 300, title: 'Colonel' },
  { rank: 150, title: 'Major' },
  { rank: 75, title: 'Captain' },
  { rank: 35, title: 'Lieutenant' },
  { rank: 15, title: 'Sergeant' },
  { rank: 5, title: 'Corporal' },
  { rank: 1, title: 'Private' },
  { rank: 0, title: 'Dog Food' },
]

export type TankAppearance = {
  barrel: string
  turret: string
  front: string
  back: string
  sprayCan: { top: string; bottom: string; treads: string }
}

export type Profile = {
  username: string
  playerId: string
  level: number
  xp: string
  rankName: string
  createdRaw: string
  ageDays: number
  tank: TankAppearance
}

export async function fetchIronVaultProfile(username: string): Promise<Profile | null> {
  const trimmed = username.trim()
  if (!trimmed) return null

  try {
    const res = await fetch(`${IRONVAULT_ORIGIN}/api/getProfileByUsername`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: trimmed,
    })
    if (!res.ok) return null

    const json = await res.json()
    if (!json?.result || !json?.data) return null

    const d = json.data
    const createdMs = Number(d.created) * 1000
    const ageDays = Math.floor((Date.now() - createdMs) / 86_400_000)

    const rawLevel = Math.floor((1 + Math.sqrt(1 + (8 * Number(d.xp || 0)) / 1000)) / 2)
    const level = Math.min(20, Math.max(1, rawLevel))
    const matchedRank = RANKS.find((r) => Number(d.rank || 0) >= r.rank) ?? RANKS[RANKS.length - 1]

    const pickColor = (c: any) =>
      c?.type === 'numeric' ? c.numericValue : c?.imageValue || '0xcccccc'

    return {
      username: d.username,
      playerId: String(d.playerId),
      level,
      xp: Number(d.xp || 0).toLocaleString(),
      rankName: matchedRank.title,
      createdRaw: new Date(createdMs).toISOString(),
      ageDays,
      tank: {
        barrel: String(d.barrelAccessory || '0'),
        turret: String(d.turretAccessory || '0'),
        front: String(d.frontAccessory || '0'),
        back: String(d.backAccessory || '0'),
        sprayCan: {
          top: pickColor(d.turretColour),
          bottom: pickColor(d.baseColour),
          treads: pickColor(d.treadColour),
        },
      },
    }
  } catch (err) {
    console.error('[fetchIronVaultProfile] Failed:', err)
    return null
  }
}

function loadGarageImg(path: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = `${IRONVAULT_ORIGIN}/assets/images/garage/${path}`
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load ${path}`))
  })
}

async function drawTintedPart(ctx: CanvasRenderingContext2D, partPath: string, color: string) {
  const off = document.createElement('canvas')
  off.width = 640
  off.height = 384
  const octx = off.getContext('2d')!

  const val = color || '0xcccccc'
  const hexMatch = val.match(/^0x([0-9a-f]{6})$/i)
  const numMatch = val.match(/^\d+$/)

  const baseImg = await loadGarageImg(partPath)
  if (hexMatch || !numMatch) {
    const hex = hexMatch ? `#${hexMatch[1].toUpperCase()}` : '#CCCCCC'
    octx.fillStyle = hex
    octx.fillRect(0, 0, baseImg.width, baseImg.height)
    octx.globalCompositeOperation = 'destination-in'
    octx.drawImage(baseImg, 0, 0, baseImg.width, baseImg.height)
  } else {
    octx.drawImage(baseImg, 0, 0, 640, 384)
    const patternImg = await loadGarageImg(`colours/colour${val}-320@2x.png`)
    octx.globalCompositeOperation = 'source-in'
    octx.drawImage(patternImg, 0, 0, 640, 384)
  }
  ctx.drawImage(off, 0, 0, 640, 384)
}

export async function drawTankCanvas(canvas: HTMLCanvasElement, tank: TankAppearance) {
  canvas.width = 640
  canvas.height = 384
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, 640, 384)

  const drawLayer = async (path: string) => {
    const img = await loadGarageImg(path)
    ctx.drawImage(img, 0, 0, img.width, img.height)
  }

  try {
    if (tank.back && tank.back !== '0') await drawLayer(`accessories/back${tank.back}-320@2x.png`)
    await drawTintedPart(ctx, 'parts/leftTread-320@2x.png', tank.sprayCan.treads)
    await drawLayer('parts/leftTreadShade-320@2x.png')
    await drawTintedPart(ctx, 'parts/turret-320@2x.png', tank.sprayCan.top)
    await drawLayer('parts/turretShade-320@2x.png')
    await drawTintedPart(ctx, 'parts/base-320@2x.png', tank.sprayCan.bottom)
    await drawLayer('parts/baseShade-320@2x.png')
    await drawTintedPart(ctx, 'parts/rightTread-320@2x.png', tank.sprayCan.treads)
    await drawLayer('parts/rightTreadShade-320@2x.png')
    await drawTintedPart(ctx, 'parts/barrel-320@2x.png', tank.sprayCan.top)
    await drawLayer('parts/barrelShade-320@2x.png')
    if (tank.turret && tank.turret !== '0') await drawLayer(`accessories/turret${tank.turret}-320@2x.png`)
    if (tank.front && tank.front !== '0') await drawLayer(`accessories/front${tank.front}-320@2x.png`)
    if (tank.barrel && tank.barrel !== '0') await drawLayer(`accessories/barrel${tank.barrel}-320@2x.png`)
  } catch (err) {
    console.error('[drawTankCanvas] Error drawing tank:', err)
  }
}

/* ---- Data store (browser localStorage — replace with a real database later) ---- */
type DB = {
  clans: Clan[]
  members: Member[]
  applications: Application[]
  matches: Match[]
  votes: Vote[]
  seq: number
}

const LS_KEY = 'tt-clan-season-db-v1'

function seed(): DB {
  const clan = (
    id: number,
    name: string,
    tag: string,
    color: string,
    description: string,
    points: number,
    wins: number,
    draws: number,
    losses: number,
    sf: number,
    sa: number,
    leader: string | null,
    memberNames: string[],
  ): DB => {
    const members: Member[] = memberNames.map((u, i) => ({
      clan_id: id,
      username: u,
      joined_at: `2027-01-0${(i % 9) + 1}T12:00:00Z`,
    }))
    return {
      clans: [
        {
          id,
          name,
          tag,
          color,
          description,
          points,
          created_at: '2026-12-15T10:00:00Z',
          max_members: 4,
          leader_username: leader,
          wins,
          draws,
          losses,
          score_for: sf,
          score_against: sa,
        },
      ],
      members,
      applications: [],
      matches: [],
      votes: [],
      seq: 1000,
    }
  }

  const parts: DB[] = [
    clan(1, 'Red', 'RED', '#dc2626', 'Blood-red and relentless.', 34, 9, 4, 3, 118, 96, 'TankAce', ['TankAce', 'RedBaron', 'Scarlet']),
    clan(2, 'Blue', 'AZL', '#2563eb', 'Cool heads, cold precision.', 31, 8, 4, 4, 110, 102, 'BlueSteel', ['BlueSteel', 'Cobalt', 'Ripple', 'Frost']),
    clan(3, 'Green', 'EMR', '#16a34a', 'Patient. Poisonous. Precise.', 29, 7, 5, 4, 104, 99, null, ['Viper', 'Moss', 'Jade']),
    clan(4, 'Orange', 'ORA', '#d97706', 'Golden guns, golden runs.', 27, 7, 3, 6, 98, 101, 'Sundriver', ['Sundriver', 'Honey', 'Topaz']),
    clan(5, 'Purple', 'PUR', '#663399', 'Silent movers, sudden strikers.', 24, 6, 3, 7, 92, 98, null, ['Nightshade', 'Ultra', 'Plum']),
    clan(6, 'Yellow', 'YLW', '#FFEA00', 'Bright, fast, first to fire.', 21, 5, 3, 8, 88, 104, null, ['Reef', 'Flamingo', 'Peach']),
    clan(7, 'White', 'WHI', '#ffffff', 'Blankly Lethal. Lethally blank.', 18, 4, 3, 9, 80, 96, 'Tidecaller', ['Tidecaller', 'Lagoon']),
    clan(8, 'Black', 'ONYX', '#000000', 'Black Tanks , darker intentions.', 15, 3, 3, 10, 74, 99, null, ['Fizz', 'Neon', 'Buzz']),
    clan(9, 'Pink', 'PNK', '#FFC0CB', 'Vibrant on the outside , relentless inside..', 12, 2, 3, 11, 66, 98, null, ['Pesto', 'Branch', 'Loam']),
    clan(10, 'Cyan', 'CYN', '#00ffff', 'Mightily light , lightly might.', 9, 1, 3, 12, 60, 102, null, ['Shade', 'Graphite']),
  ]

  const db: DB = { clans: [], members: [], applications: [], matches: [], votes: [], seq: 1000 }
  for (const p of parts) {
    db.clans.push(...p.clans)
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
  applications: Application[]
  matches: Match[]
  votes: VoteTally[]
}

export function getClanDetail(id: number, adminPassword?: string | null): ClanDetailData {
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
  const admin = adminPassword === ADMIN_PASSWORD
  const applications = admin ? db.applications.filter((a) => a.applied_clan_id === clanId) : []
  const memberCount = members.length
  return { clan: c ? { ...c, member_count: memberCount } : null, members, applications, matches, votes: tally }
}

export function getPendingApplications(adminPassword: string): (Application & { applied_clan_name: string | null; applied_clan_color: string | null })[] {
  if (adminPassword !== ADMIN_PASSWORD) return []
  return db.applications
    .filter((a) => a.status === 'pending')
    .map((a) => {
      const c = clanOf(a.applied_clan_id)
      return { ...a, applied_clan_name: c?.name ?? null, applied_clan_color: c?.color ?? null }
    })
}

/* Simulated IronVault check — accepts any username of 3+ characters.
   To verify for real, point this at the IronVault API from a server. */
export function verifyPlayer(username: string): { ok: boolean; error?: string; profile?: Profile } {
  const u = username.trim()
  if (u.length < 3) return { ok: false, error: 'Type your full Tank Trouble username (3+ characters).' }
  const created = new Date(Date.now() - 1000 * 60 * 60 * 24 * 730)
  return {
    ok: true,
    profile: {
      username: u,
      playerId: String(100000 + ((u.length * 7919) % 899999)),
      level: 10 + (u.length % 20),
      xp: '4,320',
      rankName: 'Commander',
      createdRaw: created.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
      ageDays: 730,
    },
  }
}

export function applyToClan(input: {
  clanId: number
  username: string
  message: string
  leaderInterest: boolean
  mainServer: string
}): { ok: boolean; error?: string; clanName?: string } {
  const c = clanOf(input.clanId)
  if (!c) return { ok: false, error: 'Pick a clan.' }
  const count = db.members.filter((m) => m.clan_id === c.id).length
  if (count >= c.max_members) return { ok: false, error: `${c.name} is full.` }
  if (!signupsOpen()) return { ok: false, error: 'Sign-ups are closed.' }
  db.seq += 1
  db.applications.push({
    id: db.seq,
    username: input.username,
    account_created: new Date(Date.now() - 1000 * 60 * 60 * 24 * 730).toISOString(),
    message: input.message,
    status: 'pending',
    created_at: new Date().toISOString(),
    rank_name: 'Commander',
    level: 10 + (input.username.length % 20),
    leader_interest: input.leaderInterest,
    main_server: input.mainServer,
    applied_clan_id: c.id,
  })
  save(db)
  return { ok: true, clanName: c.name }
}

export function adminAction(input: {
  password: string
  applicationId: number
  action: 'assign' | 'reject'
  clanId?: number
}): { ok: boolean; error?: string; action?: 'assigned' | 'rejected'; clanName?: string } {
  if (input.password !== ADMIN_PASSWORD) return { ok: false, error: 'Wrong password.' }
  const app = db.applications.find((a) => a.id === input.applicationId)
  if (!app) return { ok: false, error: 'Application not found.' }
  if (input.action === 'reject') {
    app.status = 'rejected'
    save(db)
    return { ok: true, action: 'rejected' }
  }
  const c = input.clanId ? clanOf(input.clanId) : undefined
  if (!c) return { ok: false, error: 'Pick a clan to assign to.' }
  if (db.members.filter((m) => m.clan_id === c.id).length >= c.max_members) {
    return { ok: false, error: `${c.name} is full.` }
  }
  db.seq += 1
  db.members.push({ clan_id: c.id, username: app.username, joined_at: new Date().toISOString() })
  app.status = 'assigned'
  save(db)
  return { ok: true, action: 'assigned', clanName: c.name }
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
  db.seq += 1
  db.matches.push({
    id: db.seq,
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
