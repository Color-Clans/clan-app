/* Live data layer — reads everything from the Google Sheet via Apps Script. */

export const API_URL =
  'https://script.google.com/macros/s/AKfycbwDOBeZSuDOzwOZhkhm8Wxf1sEOaaTONedWSq-COKOXrT9B6S4AL8jZcl2WaOJu57x7aQ/exec'

export const ADMIN_PASSWORD = 'ANDREY3'

/* ---- Season constants (banner + countdowns) ---- */
export const SEASON_NAME = '2027 Season'
export const SEASON_START = '2027-01-01T00:00:00Z'
export const SEASON_END = '2027-12-20T23:59:59Z'
export const SIGNUP_OPEN = '2026-12-14T00:00:00Z'
export const SIGNUP_CLOSE = '2026-12-30T23:59:59Z'
export const MONTHLY_MATCH_CAP = 5

export type SeasonStatus = 'pre' | 'signups' | 'interseason' | 'live' | 'ended'

export function seasonStatus(now: Date = new Date()): SeasonStatus {
  if (now < new Date(SIGNUP_OPEN)) return 'pre'
  if (now <= new Date(SIGNUP_CLOSE)) return 'signups'
  if (now < new Date(SEASON_START)) return 'interseason'
  if (now <= new Date(SEASON_END)) return 'live'
  return 'ended'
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

/* ---- Types (mirror the Apps Script response) ---- */
export type ClanStat = {
  id: number
  name: string
  tag: string
  color: string
  formUrl: string
  maxMembers: number
  leader: string | null
  memberCount: number
  wins: number
  draws: number
  losses: number
  points: number
  scoreFor: number
  scoreAgainst: number
}

export type MemberRow = { clan: string; username: string; joined: string }

export type MatchRow = {
  winner: string
  loser: string
  winnerScore: number
  loserScore: number
  winnerClan: string | null
  loserClan: string | null
  winnerColor: string | null
  loserColor: string | null
  winnerPoints: number
  loserPoints: number
  date: string
}

export type SiteData = {
  ok: boolean
  clans: ClanStat[]
  members: MemberRow[]
  matches: MatchRow[]
}

/* ---- Fetching (30s cache so we don't hammer the Sheet) ---- */
let cache: { data: SiteData; at: number } | null = null
const TTL = 30_000

export async function getSiteData(force = false): Promise<SiteData> {
  if (!force && cache && Date.now() - cache.at < TTL) return cache.data
  const res = await fetch(`${API_URL}?nocache=${Date.now()}`, { cache: 'no-store' })
  if (!res.ok) throw new Error('Could not reach the clan database. Try again in a moment.')
  const data = (await res.json()) as SiteData
  if (!data || data.ok !== true) throw new Error('The clan database returned an error.')
  cache = { data, at: Date.now() }
  return data
}

export async function checkSignup(username: string): Promise<{ signedUp: boolean; clan: string | null }> {
  const res = await fetch(`${API_URL}?check=${encodeURIComponent(username.trim())}&nocache=${Date.now()}`, {
    cache: 'no-store',
  })
  if (!res.ok) throw new Error('Could not reach the clan database.')
  return (await res.json()) as { signedUp: boolean; clan: string | null }
}

export type ReportInput = {
  password: string
  player1Username: string
  player1Score: number
  player2Username: string
  player2Score: number
}

export type ReportResult = {
  ok: boolean
  error?: string
  isDraw?: boolean
  winnerName?: string
  loserName?: string
  winnerScore?: number
  loserScore?: number
}

/* Records a 1v1 by appending a row to the Matches tab (needs the admin password). */
export async function reportMatch(input: ReportInput): Promise<ReportResult> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error('Could not record the match. Try again.')
  const data = (await res.json()) as ReportResult
  cache = null // force a fresh read next time
  return data
}
/* Adds a member by appending a row to the Members tab (needs the admin password). */
export async function addMember(input: {
  password: string
  clan: string
  username: string
}): Promise<{ ok: boolean; error?: string; clan?: string; username?: string }> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...input, action: 'addMember' }),
  })
  if (!res.ok) throw new Error('Could not add the member. Try again.')
  const data = (await res.json()) as { ok: boolean; error?: string; clan?: string; username?: string }
  cache = null
  return data
}

/* Removes a member from the Members tab (needs the admin password). */
export async function removeMember(input: { password: string; username: string }): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...input, action: 'removeMember' }),
  })
  if (!res.ok) throw new Error('Could not remove the member. Try again.')
  const data = (await res.json()) as { ok: boolean; error?: string }
  cache = null
  return data
}
