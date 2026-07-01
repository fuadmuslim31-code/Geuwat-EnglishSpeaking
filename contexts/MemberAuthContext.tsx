'use client'

import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { clearStoredUser, getStoredUser } from '@/lib/auth'
import { getDeviceId } from '@/lib/device'
import type { Profile, User, UserSubscription } from '@/types/database'

type SessionHealth = 'healthy' | 'degraded'
type DegradedReason = 'network' | 'auth' | 'data'
type SessionLossSource = 'initial-session' | 'auth-change' | 'session-recheck'

interface AuthContextType {
  user: User | null
  hasSession: boolean
  loading: boolean
  authIssue: string | null
  sessionHealth: SessionHealth
  degradedReason: DegradedReason | null
  signUp: (email: string, password: string, userData: Partial<User>) => Promise<{ success: boolean; error?: string }>
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const ACTIVITY_PERSIST_INTERVAL_MS = 15_000
const OFFLINE_DEBOUNCE_MS = 3000
const CACHED_USER_TTL_MS = 30 * 60 * 1000
const CACHED_USER_KEY = 'auth_cached_user'
const CACHED_USER_AT_KEY = 'auth_cached_user_at'

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [hasSession, setHasSession] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<string | null>(null)
  const [authIssue, setAuthIssue] = useState<string | null>(null)
  const [sessionHealth, setSessionHealth] = useState<SessionHealth>('healthy')
  const [degradedReason, setDegradedReason] = useState<DegradedReason | null>(null)

  const userRef = useRef<User | null>(null)
  const hasSessionRef = useRef(false)
  const idleTimerRef = useRef<number | null>(null)
  const absoluteTimerRef = useRef<number | null>(null)
  const offlineDebounceRef = useRef<number | null>(null)
  const userFetchRef = useRef<{ userId: string; promise: Promise<User | null> } | null>(null)
  const deviceCheckInFlightRef = useRef<Promise<void> | null>(null)
  const logoutInProgressRef = useRef(false)
  const lastVerifiedSessionUserIdRef = useRef<string | null>(null)
  const lastActivityRef = useRef<number>(Date.now())
  const lastActivityPersistedAtRef = useRef<number>(0)
  const sessionHealthRef = useRef<SessionHealth>('healthy')
  const degradedReasonRef = useRef<DegradedReason | null>(null)
  const manualSignOutRef = useRef(false)
  const isDev = process.env.NODE_ENV === 'development'

  const autoSessionTimeoutEnabled = false
  const idleTimeoutMs = 15 * 60 * 1000
  const absoluteTimeoutMs = 24 * 60 * 60 * 1000

  const logAuthDebug = (...args: unknown[]) => {
    if (!isDev) return
    console.info('[AuthProvider]', ...args)
  }

  const isAbortLikeError = (error: unknown) => {
    if (!error) return false
    if (typeof DOMException !== 'undefined' && error instanceof DOMException) {
      return error.name === 'AbortError'
    }
    if (error instanceof Error) {
      const name = error.name.toLowerCase()
      const message = error.message.toLowerCase()
      return (
        name.includes('abort') ||
        message.includes('signal is aborted') ||
        message.includes('aborted without reason')
      )
    }
    return false
  }

  const setDegradedReasonSafe = (next: DegradedReason | null) => {
    degradedReasonRef.current = next
    setDegradedReason(next)
  }

  const setSessionHealthSafe = (next: SessionHealth, reason: DegradedReason | null = null) => {
    sessionHealthRef.current = next
    setSessionHealth(next)
    if (next === 'healthy') {
      setDegradedReasonSafe(null)
      return
    }
    if (reason) {
      setDegradedReasonSafe(reason)
    }
  }

  const setUserSafe = (nextUser: User | null) => {
    userRef.current = nextUser
    setUser(nextUser)
  }

  const setHasSessionSafe = (nextHasSession: boolean) => {
    hasSessionRef.current = nextHasSession
    setHasSession(nextHasSession)
  }

  const getCachedUser = (): User | null => {
    try {
      const raw = localStorage.getItem(CACHED_USER_KEY)
      if (!raw) return null
      return JSON.parse(raw) as User
    } catch {
      return null
    }
  }

  const setCachedUser = (nextUser: User | null) => {
    if (!nextUser) {
      localStorage.removeItem(CACHED_USER_KEY)
      localStorage.removeItem(CACHED_USER_AT_KEY)
      return
    }
    localStorage.setItem(CACHED_USER_KEY, JSON.stringify(nextUser))
    localStorage.setItem(CACHED_USER_AT_KEY, String(Date.now()))
  }

  const isCachedUserFresh = () => {
    const raw = localStorage.getItem(CACHED_USER_AT_KEY)
    if (!raw) return false
    const cachedAt = Number(raw)
    if (!Number.isFinite(cachedAt)) return false
    return Date.now() - cachedAt <= CACHED_USER_TTL_MS
  }

  const handleMissingUserData = (
    sessionUserId: string,
    cachedUser: User | null,
    source: 'session-check' | 'auth-change',
  ) => {
    const hasMatchingCache = cachedUser?.id === sessionUserId
    logAuthDebug(`${source}:missing-user-data`, {
      sessionUserId,
      hasMatchingCache,
      currentUserId: userRef.current?.id ?? null,
    })

    if (hasMatchingCache && cachedUser) {
      setUserSafe(cachedUser)
      setAuthIssue(null)
    } else {
      setUserSafe(null)
      setAuthIssue('Data akun belum siap. Coba refresh halaman.')
    }

    setSessionHealthSafe('degraded', 'data')
  }

  const clearSessionTimers = () => {
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current)
      idleTimerRef.current = null
    }
    if (absoluteTimerRef.current) {
      window.clearTimeout(absoluteTimerRef.current)
      absoluteTimerRef.current = null
    }
  }

  const clearOfflineDebounce = () => {
    if (offlineDebounceRef.current) {
      window.clearTimeout(offlineDebounceRef.current)
      offlineDebounceRef.current = null
    }
  }

  const persistActivityIfDue = (force = false) => {
    const now = Date.now()
    if (!force && now - lastActivityPersistedAtRef.current < ACTIVITY_PERSIST_INTERVAL_MS) {
      return
    }
    localStorage.setItem('auth_last_activity', String(lastActivityRef.current))
    lastActivityPersistedAtRef.current = now
  }

  const startSessionTimers = () => {
    clearSessionTimers()
    if (!autoSessionTimeoutEnabled) return

    const now = Date.now()
    const sessionStart = Number(localStorage.getItem('auth_session_start')) || now
    localStorage.setItem('auth_session_start', String(sessionStart))
    localStorage.setItem('auth_last_activity', String(lastActivityRef.current))

    idleTimerRef.current = window.setTimeout(async () => {
      setNotice('Sesi berakhir karena tidak ada aktivitas (15 menit).')
      await signOut()
      router.replace('/login')
    }, idleTimeoutMs)

    const absoluteRemaining = sessionStart + absoluteTimeoutMs - now
    absoluteTimerRef.current = window.setTimeout(async () => {
      setNotice('Sesi berakhir (24 jam). Silakan login ulang.')
      await signOut()
      router.replace('/login')
    }, Math.max(absoluteRemaining, 1000))
  }

  const bumpActivity = () => {
    lastActivityRef.current = Date.now()
    persistActivityIfDue(false)
    if (autoSessionTimeoutEnabled && hasSessionRef.current) startSessionTimers()
  }

  const fetchUserData = async (userId: string): Promise<User | null> => {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, avatar_url, updated_at')
      .eq('id', userId)
      .single() as { data: Profile | null; error: unknown }

    const { data: subscription } = await supabase
      .from('user_subscriptions')
      .select('status, end_date')
      .eq('user_id', userId)
      .single() as { data: UserSubscription | null; error: unknown }

    if (profileError || !profile) return null

    const subscriptionData = subscription ?? null

    const normalizeSubscriptionStatus = (status: string | null, endDate: string | null) => {
      const normalized = typeof status === 'string' ? status.toLowerCase() : ''
      const inactiveStatuses = new Set(['inactive', 'suspend', 'ban', 'unpaid', 'expired', 'free'])

      if (inactiveStatuses.has(normalized)) {
        return 'inactive'
      }

      if (endDate) {
        const expiry = new Date(endDate)
        if (!Number.isNaN(expiry.getTime()) && expiry.getTime() <= Date.now()) {
          return 'inactive'
        }
      }

      return 'active'
    }

    return {
      id: profile.id,
      email: profile.email ?? '',
      fullname: profile.full_name ?? '',
      avatar_url: profile.avatar_url ?? null,
      whatsapp: null,
      role: 'member',
      status: normalizeSubscriptionStatus(subscriptionData?.status ?? null, subscriptionData?.end_date ?? null),
      tier: 'Rookie',
      tier_period: null,
      referral_code: '',
      referred_by: null,
      membership_start: null,
      subscription_expires_at: subscriptionData?.end_date ?? null,
      balance: '0',
      referral_period: new Date().toISOString().slice(0, 7),
      monthly_referral_count: 0,
      created_at: profile.updated_at ?? new Date().toISOString(),
      updated_at: profile.updated_at ?? null,
    } as User
  }

  const fetchUserDataDedup = async (userId: string) => {
    const inFlight = userFetchRef.current
    if (inFlight && inFlight.userId === userId) return inFlight.promise

    const promise = fetchUserData(userId)
      .then((data) => data ?? null)
      .finally(() => {
        if (userFetchRef.current?.userId === userId) {
          userFetchRef.current = null
        }
      })

    userFetchRef.current = { userId, promise }
    return promise
  }

  const finalizeLogout = (reason: string) => {
    logAuthDebug('session:final-logout', { reason })
    logoutInProgressRef.current = true
    setHasSessionSafe(false)
    setUserSafe(null)
    setSessionHealthSafe('healthy')
    setNotice(null)
    setAuthIssue(null)
    lastVerifiedSessionUserIdRef.current = null
    localStorage.removeItem('auth_session_start')
    localStorage.removeItem('auth_last_activity')
    clearStoredUser(false)
    setCachedUser(null)
    logoutInProgressRef.current = false
  }

  const handleSessionRecovered = (sessionUser: { id: string }) => {
    setHasSessionSafe(true)
    setSessionHealthSafe('healthy')
    setNotice(null)
    setAuthIssue(null)
    logAuthDebug('session:recovered', { userId: sessionUser.id })
  }

  const handleSessionLoss = (params: {
    source: SessionLossSource
    reason: string
    sessionUser: { id: string } | null
  }) => {
    const { source, reason } = params
    if (manualSignOutRef.current) {
      finalizeLogout(`manual-signout:${source}`)
      return false
    }

    const cachedUser = getCachedUser()
    const currentUser = userRef.current
    const hadUser = !!cachedUser || !!currentUser

    finalizeLogout(`session-lost:${source}:${reason}`)

    if (hadUser) {
      setAuthIssue('Sesi berakhir. Silakan login ulang.')
      setNotice('Sesi berakhir. Silakan login ulang.')
    }

    return false
  }

  const verifyDeviceAccess = async (sessionUserId: string, reason: 'initial' | 'auth-change') => {
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
    if (currentPath !== '/dashboard') {
      logAuthDebug('verifyDeviceAccess:skip-non-dashboard', { reason, currentPath })
      return
    }

    if (lastVerifiedSessionUserIdRef.current === sessionUserId) {
      logAuthDebug('verifyDeviceAccess:skip-already-verified', { reason, sessionUserId })
      return
    }

    if (deviceCheckInFlightRef.current) {
      logAuthDebug('verifyDeviceAccess:skip-in-flight', { reason, sessionUserId })
      return deviceCheckInFlightRef.current
    }

    const runCheck = async () => {
      logAuthDebug('verifyDeviceAccess:start', { reason, sessionUserId })
      const deviceId = getDeviceId()
      if (!deviceId) {
        logAuthDebug('verifyDeviceAccess:no-device-id -> pairing redirect')
        router.replace('/device-pairing')
        return
      }

      const { data, error } = await (supabase as any)
        .from('devices')
        .select('id, revoked')
        .eq('user_id', sessionUserId)
        .eq('device_id', deviceId)
        .maybeSingle()

      if (error) {
        console.warn('Device check error:', (error as Error).message)
        logAuthDebug('verifyDeviceAccess:error', { message: (error as Error).message })

        if ((error as Error).message.includes('Invalid API key')) {
          setAuthIssue('Kunci Supabase publik tidak valid. Periksa NEXT_PUBLIC_SUPABASE_ANON_KEY.')
          setNotice('Kunci Supabase publik tidak valid. Silakan perbaiki konfigurasi env.')
          setSessionHealthSafe('degraded', 'auth')
        }

        return
      }

      if (!data) {
        const { error: registerError } = await (supabase as any).rpc('register_device', {
          p_device_id: deviceId,
          p_label: /Mobi|Android/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
          p_user_agent: navigator.userAgent,
          p_ip: null,
        })

        if (registerError) {
          if (registerError.message?.includes('MAX_DEVICE_REACHED')) {
            const { data: recheckDevice } = await (supabase as any)
              .from('devices')
              .select('id, revoked')
              .eq('user_id', sessionUserId)
              .eq('device_id', deviceId)
              .maybeSingle()

            if (!recheckDevice || recheckDevice.revoked) {
              logAuthDebug('verifyDeviceAccess:final-redirect-pairing', { reason, sessionUserId })
              router.replace('/device-pairing')
              return
            }

            lastVerifiedSessionUserIdRef.current = sessionUserId
            logAuthDebug('verifyDeviceAccess:recheck-success', { reason, sessionUserId })
            return
          }

          console.warn('Device register error:', (registerError as Error).message)
          logAuthDebug('verifyDeviceAccess:register-error-no-redirect', {
            reason,
            message: (registerError as Error).message,
          })
          return
        }

        lastVerifiedSessionUserIdRef.current = sessionUserId
        logAuthDebug('verifyDeviceAccess:register-success', { reason, sessionUserId })
        return
      }

      if (data?.revoked) {
        finalizeLogout('verifyDeviceAccess:revoked')
        logAuthDebug('verifyDeviceAccess:revoked -> pairing redirect')
        router.replace('/device-pairing')
        return
      }

      lastVerifiedSessionUserIdRef.current = sessionUserId
      logAuthDebug('verifyDeviceAccess:success', { reason, sessionUserId })
    }

    const checkPromise = runCheck().finally(() => {
      deviceCheckInFlightRef.current = null
    })
    deviceCheckInFlightRef.current = checkPromise
    return checkPromise
  }

  const loadStoredSession = async () => {
    try {
      if (typeof window !== 'undefined' && !navigator.onLine) {
        setSessionHealthSafe('degraded', 'network')
        setNotice('Koneksi tidak stabil. Mode belajar tetap berjalan.')
        logAuthDebug('loadStoredSession:offline-start')
      }

      const storedUser = getStoredUser()
      if (!storedUser) {
        const hadUser = !!userRef.current
        if (hadUser) {
          handleSessionLoss({
            source: 'initial-session',
            reason: 'stored-user-missing',
            sessionUser: null,
          })
        } else {
          logAuthDebug('loadStoredSession:no-stored-user')
          if (!logoutInProgressRef.current) {
            finalizeLogout('initial-no-user')
          }
        }
        setLoading(false)
        return
      }

      handleSessionRecovered(storedUser)
      setHasSessionSafe(true)
      if (typeof window === 'undefined' || navigator.onLine) {
        setSessionHealthSafe('healthy')
      }

      const cachedUser = getCachedUser()
      if (cachedUser?.id === storedUser.id) {
        setUserSafe(cachedUser)
      } else {
        setUserSafe(storedUser)
      }

      void verifyDeviceAccess(storedUser.id, 'initial')
      if (!cachedUser || cachedUser.id !== storedUser.id || !isCachedUserFresh()) {
        try {
          const userData = await fetchUserDataDedup(storedUser.id)
          if (!userData) {
            handleMissingUserData(storedUser.id, cachedUser, 'session-check')
          } else {
            setUserSafe(userData)
            setCachedUser(userData)
            setAuthIssue(null)
          }
        } catch (error) {
          console.error('Error fetching user data on session check:', error)
          if (!cachedUser || cachedUser.id !== storedUser.id) {
            setUserSafe(null)
          }
          setAuthIssue('Gagal memuat data akun. Coba refresh halaman.')
          setSessionHealthSafe('degraded', 'data')
        }
      }

      const lastActivityStored = Number(localStorage.getItem('auth_last_activity')) || Date.now()
      lastActivityRef.current = lastActivityStored
      startSessionTimers()
    } catch (error) {
      if (isAbortLikeError(error)) {
        logAuthDebug('loadStoredSession:aborted')
        return
      }

      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      if (errorMessage) {
        console.error('Authentication error:', error)
        logAuthDebug('loadStoredSession:error', { errorMessage })
      }
      handleSessionLoss({
        source: 'initial-session',
        reason: 'exception',
        sessionUser: null,
      })
      setAuthIssue((prev) => prev ?? 'Terjadi kendala koneksi. Coba refresh halaman.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const handleOnline = () => {
      clearOfflineDebounce()
      setSessionHealthSafe('healthy')
      setNotice(null)
      setAuthIssue(null)
      logAuthDebug('network:online')
    }

    const handleOffline = () => {
      clearOfflineDebounce()
      offlineDebounceRef.current = window.setTimeout(() => {
        setSessionHealthSafe('degraded', 'network')
        setNotice('Koneksi tidak stabil. Mode belajar tetap berjalan.')
        logAuthDebug('network:offline-debounced')
      }, OFFLINE_DEBOUNCE_MS)
    }

    const activityEvents: Array<keyof WindowEventMap> = ['mousedown', 'keydown', 'touchstart']
    activityEvents.forEach((event) => window.addEventListener(event, bumpActivity, { passive: true }))

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        persistActivityIfDue(true)
        return
      }
      lastActivityRef.current = Date.now()
      persistActivityIfDue(false)
      if (autoSessionTimeoutEnabled && hasSessionRef.current) {
        startSessionTimers()
      }
    }

    const handleLifecycleFlush = () => {
      persistActivityIfDue(true)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', handleLifecycleFlush, { passive: true })
    window.addEventListener('beforeunload', handleLifecycleFlush)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('auth-storage-change', loadStoredSession)

    void loadStoredSession()

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      activityEvents.forEach((event) => window.removeEventListener(event, bumpActivity))
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', handleLifecycleFlush)
      window.removeEventListener('beforeunload', handleLifecycleFlush)
      window.removeEventListener('auth-storage-change', loadStoredSession)
      clearSessionTimers()
      clearOfflineDebounce()
    }
  }, [])

  const signUp = async (email: string, password: string, userData: Partial<User>) => {
    return {
      success: false,
      error: 'Signup dengan email dan password tidak didukung. Gunakan Google.',
    }
  }

  const signIn = async (email: string, password: string) => {
    return {
      success: false,
      error: 'Login dengan email dan password tidak didukung. Gunakan Google.',
    }
  }

  const signOut = async () => {
    try {
      manualSignOutRef.current = true
      clearSessionTimers()
      clearOfflineDebounce()
      finalizeLogout('manual-signout')
    } catch (error) {
      console.error('Sign out error:', error)
    } finally {
      manualSignOutRef.current = false
    }
  }

  const value: AuthContextType = {
    user,
    hasSession,
    loading,
    authIssue,
    sessionHealth,
    degradedReason,
    signUp,
    signIn,
    signOut,
  }

  return (
    <AuthContext.Provider value={value}>
      {notice && (
        <div className="fixed top-0 left-0 right-0 z-[999] bg-amber-500/90 text-black text-sm px-4 py-2 text-center">
          {notice}
        </div>
      )}
      {children}
    </AuthContext.Provider>
  )
}

