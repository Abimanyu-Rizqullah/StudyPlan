/**
 * Google Identity Services (GIS) — OAuth token flow.
 *
 * Hanya aktif bila `VITE_GOOGLE_CLIENT_ID` diisi (lihat `.env.example`).
 * Bila belum dikonfigurasi / popup diblokir / offline, pemanggil harus
 * menyediakan fallback "mode lokal" (lihat LoginScreen).
 */

export interface GoogleProfile {
  name: string
  email: string
  picture?: string
}

interface GoogleTokenResponse {
  access_token?: string
  error?: string
  error_description?: string
}

interface GoogleTokenClient {
  requestAccessToken: (overrides?: { prompt?: string }) => void
}

interface GoogleOAuth2 {
  initTokenClient: (config: {
    client_id: string
    scope: string
    callback: (response: GoogleTokenResponse) => void
    error_callback?: (error: { type?: string; message?: string }) => void
  }) => GoogleTokenClient
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOAuth2
      }
    }
  }
}

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? ''

export const isGoogleConfigured = CLIENT_ID.length > 0

export class GoogleSignInError extends Error {
  readonly code: 'unconfigured' | 'script' | 'popup' | 'profile' | 'unknown'

  constructor(message: string, code: GoogleSignInError['code'] = 'unknown') {
    super(message)
    this.name = 'GoogleSignInError'
    this.code = code
  }
}

let scriptPromise: Promise<void> | null = null

function loadGisScript(): Promise<void> {
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-gis-client]')
    if (existing) {
      if (window.google?.accounts?.oauth2) return resolve()
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new GoogleSignInError('Gagal memuat Google Identity Services', 'script')), { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.dataset.gisClient = 'true'
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new GoogleSignInError('Gagal memuat Google Identity Services. Periksa koneksi internet.', 'script'))
    }
    document.head.appendChild(script)
  })

  return scriptPromise
}

async function fetchProfile(accessToken: string): Promise<GoogleProfile> {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!response.ok) {
    throw new GoogleSignInError('Tidak dapat mengambil profil Google.', 'profile')
  }

  const profile = (await response.json()) as {
    name?: string
    email?: string
    picture?: string
  }

  if (!profile.email) {
    throw new GoogleSignInError('Akun Google tidak menyertakan alamat email.', 'profile')
  }

  return {
    name: profile.name || profile.email.split('@')[0],
    email: profile.email,
    picture: profile.picture,
  }
}

/** Scope Google Classrom API yang dipakai sync engine (F-08). */
export const CLASSROOM_SCOPES = [
  // Identitas dasar: dipakai menandai "Terhubung ke email kampus".
  'openid',
  'email',
  'profile',
  // Data akademik read-only.
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.me.readonly',
].join(' ')

/**
 * Minta token akses dengan scope tertentu (F-08 sinkronisasi).
 * Memakai popup GIS yang sama dengan Sign-In; token hanya hidup di memori
 * selama sinkronisasi berlangsung dan tidak pernah disimpan ke IndexedDB.
 */
export async function requestGoogleAccessToken(scopes: string): Promise<string> {
  if (!isGoogleConfigured) {
    throw new GoogleSignInError(
      'Google Sign-In belum dikonfigurasi. Isi VITE_GOOGLE_CLIENT_ID di file .env.',
      'unconfigured',
    )
  }

  await loadGisScript()

  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new GoogleSignInError('Google Identity Services tidak tersedia.', 'script')
  }

  return new Promise<string>((resolve, reject) => {
    let settled = false

    const fail = (error: GoogleSignInError) => {
      if (settled) return
      settled = true
      reject(error)
    }

    try {
      const client = oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: scopes,
        callback: (response) => {
          if (!response.access_token) {
            fail(
              new GoogleSignInError(
                response.error_description || 'Google tidak mengembalikan token akses.',
                'popup',
              ),
            )
            return
          }
          settled = true
          resolve(response.access_token)
        },
        error_callback: (error) => {
          fail(
            new GoogleSignInError(
              error?.type === 'popup_closed'
                ? 'Popup Google ditutup sebelum proses selesai.'
                : 'Popup Google diblokir atau gagal dibuka.',
              'popup',
            ),
          )
        },
      })
      client.requestAccessToken()
    } catch {
      fail(new GoogleSignInError('Popup Google tidak dapat dibuka.', 'popup'))
    }
  })
}

/**
 * Membuka popup Google Sign-In dan mengembalikan profil dasar pengguna.
 * Melempar `GoogleSignInError` bila belum dikonfigurasi atau popup gagal.
 */
export async function signInWithGoogle(): Promise<GoogleProfile> {
  if (!isGoogleConfigured) {
    throw new GoogleSignInError(
      'Google Sign-In belum dikonfigurasi. Isi VITE_GOOGLE_CLIENT_ID di file .env.',
      'unconfigured',
    )
  }

  await loadGisScript()

  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new GoogleSignInError('Google Identity Services tidak tersedia.', 'script')
  }

  return new Promise<GoogleProfile>((resolve, reject) => {
    let settled = false

    const fail = (error: GoogleSignInError) => {
      if (settled) return
      settled = true
      reject(error)
    }

    const client = oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: 'openid email profile',
      callback: (response) => {
        if (!response.access_token) {
          fail(new GoogleSignInError(response.error_description || 'Google tidak mengembalikan token akses.', 'popup'))
          return
        }
        fetchProfile(response.access_token)
          .then((profile) => {
            if (settled) return
            settled = true
            resolve(profile)
          })
          .catch((error: unknown) => {
            fail(
              error instanceof GoogleSignInError
                ? error
                : new GoogleSignInError('Gagal mengambil profil Google.', 'profile'),
            )
          })
      },
      error_callback: (error) => {
        fail(
          new GoogleSignInError(
            error?.type === 'popup_closed'
              ? 'Popup Google ditutup sebelum proses selesai.'
              : 'Popup Google diblokir atau gagal dibuka.',
            'popup',
          ),
        )
      },
    })

    try {
      client.requestAccessToken({ prompt: 'select_account' })
    } catch {
      fail(new GoogleSignInError('Popup Google tidak dapat dibuka.', 'popup'))
    }
  })
}
