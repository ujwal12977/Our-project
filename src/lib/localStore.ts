import type { AppDataSnapshot } from '../types'
import { DEFAULT_PROFILES, buildDefaultCategories } from './defaults'

const DATA_KEY = 'olw_sandbox_data_v1'
const SESSION_KEY = 'olw_sandbox_session_v1'

export interface LocalSession {
  activeUserId: string
  unlockedAt: string
}

export function createEmptySnapshot(): AppDataSnapshot {
  return {
    profiles: DEFAULT_PROFILES,
    categories: buildDefaultCategories(),
    resources: [],
    notes: [],
    letters: [],
    bucketItems: [],
    calendarEvents: [],
    favourites: [],
  }
}

export function readLocalSnapshot(): AppDataSnapshot {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (!raw) return createEmptySnapshot()
    const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>
    return {
      profiles: parsed.profiles?.length ? parsed.profiles : DEFAULT_PROFILES,
      categories: parsed.categories?.length ? parsed.categories : buildDefaultCategories(),
      resources: Array.isArray(parsed.resources) ? parsed.resources : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      letters: Array.isArray(parsed.letters) ? parsed.letters : [],
      bucketItems: Array.isArray(parsed.bucketItems) ? parsed.bucketItems : [],
      calendarEvents: Array.isArray(parsed.calendarEvents) ? parsed.calendarEvents : [],
      favourites: Array.isArray(parsed.favourites) ? parsed.favourites : [],
    }
  } catch {
    return createEmptySnapshot()
  }
}

export function writeLocalSnapshot(data: AppDataSnapshot): void {
  localStorage.setItem(DATA_KEY, JSON.stringify(data))
}

export function readLocalSession(): LocalSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as LocalSession
  } catch {
    return null
  }
}

export function writeLocalSession(session: LocalSession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY)
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  }
}

export function getLocalPasscode(): string {
  return localStorage.getItem('olw_sandbox_passcode_v1') || '1120'
}

export function setLocalPasscode(newCode: string): void {
  localStorage.setItem('olw_sandbox_passcode_v1', newCode)
}
