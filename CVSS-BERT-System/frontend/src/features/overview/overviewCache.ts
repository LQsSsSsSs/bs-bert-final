import type { HistoryRow } from '../../api/cvss'
import type { ProfileScoreItem } from '../../api/profileScores'

export type OverviewCachePayload = {
  apiHealthy: boolean
  defaultTrainingMethod: string
  enabledSchemeCount: number
  recentRows: HistoryRow[]
  scoreItems: ProfileScoreItem[]
}

const CACHE_TTL_MS = 60 * 1000

let cachedAt = 0
let cachedPayload: OverviewCachePayload | null = null

export function readOverviewCache(): OverviewCachePayload | null {
  const now = Date.now()
  if (!cachedPayload || now - cachedAt > CACHE_TTL_MS) {
    return null
  }
  return cachedPayload
}

export function writeOverviewCache(payload: OverviewCachePayload): void {
  cachedAt = Date.now()
  cachedPayload = payload
}

export function clearOverviewCache(): void {
  cachedAt = 0
  cachedPayload = null
}
