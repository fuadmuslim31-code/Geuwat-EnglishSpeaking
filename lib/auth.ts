import type { User } from '@/types/database'

const GOOGLE_OAUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_AUTH_SCOPES = ['openid', 'email', 'profile'].join(' ')
const AUTH_USER_STORAGE_KEY = 'auth_current_user'

type GoogleAuthResult = {
  url: string | null
  error: Error | null
}

function dispatchAuthStorageChange() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event('auth-storage-change'))
}

function getGoogleClientId(): string {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
  if (!clientId) {
    throw new Error('Missing NEXT_PUBLIC_GOOGLE_CLIENT_ID environment variable')
  }
  return clientId
}

export function getGoogleAuthUrl(): string {
  const clientId = getGoogleClientId()
  const redirectUri = typeof window !== 'undefined'
    ? `${window.location.origin}/auth/google/callback`
    : ''

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: GOOGLE_AUTH_SCOPES,
    prompt: 'select_account',
  })

  return `${GOOGLE_OAUTH_ENDPOINT}?${params.toString()}`
}

export async function signInWithGoogle(): Promise<GoogleAuthResult> {
  try {
    return { url: getGoogleAuthUrl(), error: null }
  } catch (error) {
    console.error('Google sign in error:', error)
    return {
      url: null,
      error: error instanceof Error ? error : new Error('Unknown Google auth error'),
    }
  }
}

export async function authenticateWithGoogleToken(accessToken: string): Promise<{ success: boolean; error?: string; user?: User }> {
  try {
    const response = await fetch('/api/auth/google', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ accessToken }),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null)
      return {
        success: false,
        error: errorBody?.error || 'Google authentication failed.',
      }
    }

    const payload = await response.json()
    if (!payload.success || !payload.user) {
      return {
        success: false,
        error: payload.error || 'Invalid response from auth server.',
      }
    }

    storeCurrentUser(payload.user)
    return { success: true, user: payload.user }
  } catch (error) {
    console.error('authenticateWithGoogleToken error:', error)
    return { success: false, error: 'Terjadi kesalahan saat autentikasi Google.' }
  }
}

export function storeCurrentUser(user: User) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user))
    dispatchAuthStorageChange()
  } catch {
    // ignore storage errors
  }
}

export function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(AUTH_USER_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

export function clearStoredUser(broadcast = true) {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(AUTH_USER_STORAGE_KEY)
  if (broadcast) {
    dispatchAuthStorageChange()
  }
}

export async function signOut() {
  try {
    clearStoredUser()
    return { success: true }
  } catch (error) {
    console.error('Sign out error:', error)
    return { success: false, error: 'Failed to sign out' }
  }
}

export async function getCurrentUser() {
  return getStoredUser()
}
