import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  getLocalPasscode,
  readLocalSession,
  readLocalSnapshot,
  setLocalPasscode,
  writeLocalSession,
  writeLocalSnapshot,
} from '../lib/localStore'
import { dbUpdateProfile } from '../lib/repository'
import type { Profile } from '../types'
import { DEFAULT_PROFILES } from '../lib/defaults'

interface AuthContextValue {
  isReady: boolean
  isAuthenticated: boolean
  isLocalPreview: boolean
  userId: string | null
  profile: Profile | null
  profiles: Profile[]
  accessToken: string | null
  loginWithPasscode: (passcode: string, slot: 1 | 2) => Promise<{ ok: boolean; error?: string }>
  loginWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>
  logout: () => Promise<void>
  switchPreviewPartner: (slot: 1 | 2) => void
  updateMyProfile: (
    patch: Partial<Pick<Profile, 'display_name' | 'nickname' | 'avatar_emoji' | 'color_theme' | 'bio'>>,
  ) => Promise<void>
  changePasscode: (newPasscode: string) => Promise<{ ok: boolean; error?: string }>
  refreshProfiles: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>(DEFAULT_PROFILES)

  const refreshProfiles = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('profiles').select('*').order('slot', { ascending: true })
      if (data && data.length > 0) setProfiles(data as Profile[])
    } else {
      setProfiles(readLocalSnapshot().profiles)
    }
  }, [])

  useEffect(() => {
    let active = true

    async function init() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession()
        if (!active) return
        if (data.session) {
          setUserId(data.session.user.id)
          setAccessToken(data.session.access_token)
          await refreshProfiles()
        }
        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
          setUserId(session?.user?.id ?? null)
          setAccessToken(session?.access_token ?? null)
          if (session) {
            void refreshProfiles()
          }
        })
        setIsReady(true)
        return () => sub.subscription.unsubscribe()
      } else {
        const local = readLocalSession()
        const snap = readLocalSnapshot()
        if (active) {
          setProfiles(snap.profiles)
          if (local?.activeUserId) setUserId(local.activeUserId)
          setIsReady(true)
        }
      }
    }

    const cleanupPromise = init()
    return () => {
      active = false
      void cleanupPromise.then((fn) => {
        if (typeof fn === 'function') fn()
      })
    }
  }, [refreshProfiles])

  const loginWithPasscode = useCallback(
    async (passcode: string, slot: 1 | 2): Promise<{ ok: boolean; error?: string }> => {
      const clean = passcode.trim()
      if (!clean) return { ok: false, error: 'Please enter the passcode ♡' }

      if (isSupabaseConfigured && supabase) {
        try {
          const resp = await fetch('/api/auth/passcode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ passcode: clean, slot }),
          })
          const json = (await resp.json().catch(() => ({}))) as {
            session?: { access_token: string; refresh_token: string }
            error?: string
          }
          if (!resp.ok || !json.session) {
            return {
              ok: false,
              error: json.error || 'Incorrect passcode or server auth endpoint unavailable.',
            }
          }
          const { error: setErr } = await supabase.auth.setSession({
            access_token: json.session.access_token,
            refresh_token: json.session.refresh_token,
          })
          if (setErr) return { ok: false, error: setErr.message }
          await refreshProfiles()
          return { ok: true }
        } catch {
          return {
            ok: false,
            error:
              'Could not reach /api/auth/passcode. If running locally without Vercel dev, sign in with Email & Password below.',
          }
        }
      }

      // Explicit local preview mode (only when Supabase env vars are not set)
      const expected = getLocalPasscode()
      if (clean !== expected) {
        return { ok: false, error: 'Incorrect passcode. The initial passcode is 1120 ♡' }
      }
      const snap = readLocalSnapshot()
      const picked = snap.profiles.find((p) => p.slot === slot) || snap.profiles[0]
      writeLocalSession({ activeUserId: picked.id, unlockedAt: new Date().toISOString() })
      setProfiles(snap.profiles)
      setUserId(picked.id)
      return { ok: true }
    },
    [refreshProfiles],
  )

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          ok: false,
          error: 'Supabase is not configured yet. Use passcode 1120 for local preview or add .env.local.',
        }
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) return { ok: false, error: error.message }
      await refreshProfiles()
      return { ok: true }
    },
    [refreshProfiles],
  )

  const logout = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut()
    } else {
      writeLocalSession(null)
    }
    setUserId(null)
    setAccessToken(null)
  }, [])

  const switchPreviewPartner = useCallback((slot: 1 | 2) => {
    if (isSupabaseConfigured) return
    const snap = readLocalSnapshot()
    const picked = snap.profiles.find((p) => p.slot === slot) || snap.profiles[0]
    writeLocalSession({ activeUserId: picked.id, unlockedAt: new Date().toISOString() })
    setUserId(picked.id)
  }, [])

  const updateMyProfile = useCallback(
    async (
      patch: Partial<Pick<Profile, 'display_name' | 'nickname' | 'avatar_emoji' | 'color_theme' | 'bio'>>,
    ) => {
      if (!userId) return
      if (isSupabaseConfigured && supabase) {
        const updated = await dbUpdateProfile(userId, patch)
        setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      } else {
        const snap = readLocalSnapshot()
        const updatedProfiles = snap.profiles.map((p) =>
          p.id === userId ? { ...p, ...patch, updated_at: new Date().toISOString() } : p,
        )
        writeLocalSnapshot({ ...snap, profiles: updatedProfiles })
        setProfiles(updatedProfiles)
      }
    },
    [userId],
  )

  const changePasscode = useCallback(
    async (newPasscode: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = newPasscode.trim()
      if (clean.length < 4) return { ok: false, error: 'Passcode must be at least 4 characters.' }
      if (isSupabaseConfigured && supabase) {
        if (!accessToken) return { ok: false, error: 'Session expired. Please sign in again.' }
        try {
          const resp = await fetch('/api/auth/passcode-update', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ newPasscode: clean }),
          })
          const json = (await resp.json().catch(() => ({}))) as { error?: string }
          if (!resp.ok) return { ok: false, error: json.error || 'Could not update passcode.' }
          return { ok: true }
        } catch {
          return { ok: false, error: 'Could not reach the passcode update endpoint.' }
        }
      }
      setLocalPasscode(clean)
      return { ok: true }
    },
    [accessToken],
  )

  const profile = useMemo(
    () => profiles.find((p) => p.id === userId) || null,
    [profiles, userId],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      isReady,
      isAuthenticated: Boolean(userId),
      isLocalPreview: !isSupabaseConfigured,
      userId,
      profile,
      profiles,
      accessToken,
      loginWithPasscode,
      loginWithEmail,
      logout,
      switchPreviewPartner,
      updateMyProfile,
      changePasscode,
      refreshProfiles,
    }),
    [
      isReady,
      userId,
      profile,
      profiles,
      accessToken,
      loginWithPasscode,
      loginWithEmail,
      logout,
      switchPreviewPartner,
      updateMyProfile,
      changePasscode,
      refreshProfiles,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
