import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { userRepo } from '../data/repositories'
import type { FocusSession, User } from '../types'
import { hashPassword, normalizeEmail, verifyPassword } from '../lib/password'
import { levelForXp, nextStreakValue, XP_REWARDS } from '../lib/gamification'
import type { GoogleProfile } from '../lib/googleAuth'

export interface RegisterInput {
  name: string
  email: string
  password: string
  nim?: string
  semester?: number
  program?: string
}

interface AuthResult {
  success: boolean
  error?: string
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  /** "Ingat saya": bila false, sesi hanya bertahan sampai tab ditutup. */
  rememberMe: boolean
  login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>
  register: (data: RegisterInput) => Promise<AuthResult>
  loginWithGoogle: (googleUser: GoogleProfile) => Promise<AuthResult>
  logout: () => Promise<void>
  checkSession: () => Promise<void>
  /** Muat ulang data user dari Dexie (mis. setelah XP/streak berubah). */
  refreshUser: () => Promise<void>
  /** Tambah XP (dan hitung ulang level) untuk aksi seperti tugas/sub-tugas. */
  awardXp: (amount: number) => Promise<void>
  /** Hadiah sesi fokus selesai: +50 XP sekaligus pembaruan streak harian. */
  awardFocusSession: (session: FocusSession) => Promise<void>
  updateProfile: (data: Partial<User>) => Promise<void>
  changeEmail: (newEmail: string, currentPassword?: string) => Promise<AuthResult>
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>
  /** Hapus akun pengguna aktif dari penyimpanan lokal. */
  deleteAccount: () => Promise<void>
}

const AUTH_KEY = 'auth-storage'

/**
 * Sesi disimpan di localStorage (Ingat saya aktif) atau sessionStorage
 * (tidak aktif), sehingga preferensi pengguna benar-benar berpengaruh.
 */
const authStorage = {
  getItem: (name: string) => localStorage.getItem(name) ?? sessionStorage.getItem(name),
  setItem: (name: string, value: string) => {
    let rememberMe = true
    try {
      rememberMe = JSON.parse(value)?.state?.rememberMe !== false
    } catch {
      rememberMe = true
    }

    if (rememberMe) {
      localStorage.setItem(name, value)
      sessionStorage.removeItem(name)
    } else {
      sessionStorage.setItem(name, value)
      localStorage.removeItem(name)
    }
  },
  removeItem: (name: string) => {
    localStorage.removeItem(name)
    sessionStorage.removeItem(name)
  },
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      rememberMe: true,

      login: async (email, password, rememberMe = true) => {
        const normalizedEmail = normalizeEmail(email)
        const user = await userRepo.getByEmail(normalizedEmail)
        if (!user) {
          return { success: false, error: 'Email tidak terdaftar' }
        }

        if (!user.passwordHash) {
          if (user.authProvider === 'google') {
            return {
              success: false,
              error: 'Akun ini terdaftar dengan Google. Silakan masuk menggunakan tombol Google.',
            }
          }
          // Akun lama (dibuat sebelum hashing diterapkan): simpan hash dari
          // kata sandi yang baru dimasukkan agar login berikutnya tervalidasi.
          const legacyHash = await hashPassword(password, user.email)
          await userRepo.update(user.id, { passwordHash: legacyHash })
          set({ user: { ...user, passwordHash: legacyHash }, isAuthenticated: true, rememberMe })
          return { success: true }
        }

        const passwordValid = await verifyPassword(password, user.email, user.passwordHash)
        if (!passwordValid) {
          return { success: false, error: 'Kata sandi salah. Coba lagi.' }
        }

        set({ user, isAuthenticated: true, rememberMe })
        return { success: true }
      },

      register: async (data) => {
        const email = normalizeEmail(data.email)
        const existing = await userRepo.getByEmail(email)
        if (existing) {
          return { success: false, error: 'Email sudah terdaftar. Silakan masuk.' }
        }

        const passwordHash = await hashPassword(data.password, email)
        const newUser: User = {
          id: crypto.randomUUID(),
          name: data.name.trim(),
          email,
          nim: data.nim?.trim() ?? '',
          semester: data.semester ?? 1,
          program: data.program?.trim() ?? '',
          xp: 0,
          level: 1,
          streak: 0,
          passwordHash,
          authProvider: 'local',
          createdAt: new Date().toISOString(),
        }

        await userRepo.create(newUser)
        set({ user: newUser, isAuthenticated: true, rememberMe: true })
        return { success: true }
      },

      loginWithGoogle: async (googleUser) => {
        const email = normalizeEmail(googleUser.email)
        let user = await userRepo.getByEmail(email)

        if (!user) {
          const newUser: User = {
            id: crypto.randomUUID(),
            name: googleUser.name,
            email,
            nim: '',
            semester: 1,
            program: '',
            avatar: googleUser.picture,
            xp: 0,
            level: 1,
            streak: 0,
            authProvider: 'google',
            createdAt: new Date().toISOString(),
          }
          await userRepo.create(newUser)
          user = newUser
        }

        set({ user, isAuthenticated: true, rememberMe: true })
        return { success: true }
      },

      logout: async () => {
        // Data tugas/jadwal lokal sengaja dipertahankan (keputusan produk).
        set({ user: null, isAuthenticated: false })
      },

      checkSession: async () => {
        set({ isLoading: true })
        try {
          const { user } = get()
          if (user) {
            const freshUser = await userRepo.getById(user.id)
            if (freshUser) {
              set({ user: freshUser, isAuthenticated: true })
            } else {
              set({ user: null, isAuthenticated: false })
            }
          } else {
            set({ isAuthenticated: false })
          }
        } catch (error) {
          // Jangan biarkan sesi "menggantung": bila database tidak terbaca,
          // anggap belum masuk agar pengguna tetap bisa mencapai layar login.
          console.error('[StudyPlan] Gagal memeriksa sesi.', error)
          set({ user: null, isAuthenticated: false })
        } finally {
          set({ isLoading: false })
        }
      },

      refreshUser: async () => {
        const { user } = get()
        if (!user) return
        const freshUser = await userRepo.getById(user.id)
        if (freshUser) set({ user: freshUser })
      },

      awardXp: async (amount) => {
        const { user } = get()
        if (!user || amount === 0) return

        const xp = Math.max(0, user.xp + amount)
        const level = levelForXp(xp)
        await userRepo.update(user.id, { xp, level })
        set({ user: { ...user, xp, level } })
      },

      awardFocusSession: async (session) => {
        const { user } = get()
        if (!user || session.status !== 'completed') return

        const endedAt = session.endedAt ? new Date(session.endedAt) : new Date()
        const completedAt = Number.isNaN(endedAt.getTime()) ? new Date() : endedAt
        const xp = user.xp + XP_REWARDS.focusSession
        const level = levelForXp(xp)
        const streak = nextStreakValue(user.streak, user.lastStreakAt, completedAt)
        const lastStreakAt = completedAt.toISOString()

        await userRepo.update(user.id, { xp, level, streak, lastStreakAt })
        set({ user: { ...user, xp, level, streak, lastStreakAt } })
      },

      updateProfile: async (data) => {
        const { user } = get()
        if (user) {
          await userRepo.update(user.id, data)
          const updated = await userRepo.getById(user.id)
          if (updated) set({ user: updated })
        }
      },

      changeEmail: async (newEmail, currentPassword) => {
        const { user } = get()
        if (!user) return { success: false, error: 'Sesi tidak ditemukan.' }

        const email = normalizeEmail(newEmail)
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return { success: false, error: 'Format email tidak valid.' }
        }

        const existing = await userRepo.getByEmail(email)
        if (existing && existing.id !== user.id) {
          return { success: false, error: 'Email sudah digunakan akun lain.' }
        }

        // Hash kata sandi memakai email sebagai salt. Saat email berubah,
        // verifikasi kata sandi lama diperlukan agar hash bisa dibuat ulang.
        let passwordHash = user.passwordHash
        if (user.passwordHash) {
          if (!currentPassword) {
            return {
              success: false,
              error: 'Masukkan kata sandi saat ini untuk mengubah email.',
            }
          }
          const valid = await verifyPassword(currentPassword, user.email, user.passwordHash)
          if (!valid) {
            return { success: false, error: 'Kata sandi saat ini salah.' }
          }
          passwordHash = await hashPassword(currentPassword, email)
        }

        const patch: Partial<User> = { email }
        if (passwordHash) patch.passwordHash = passwordHash
        await userRepo.update(user.id, patch)
        set({ user: { ...user, ...patch } })
        return { success: true }
      },

      changePassword: async (currentPassword, newPassword) => {
        const { user } = get()
        if (!user) return { success: false, error: 'Sesi tidak ditemukan.' }

        if (user.passwordHash) {
          const valid = await verifyPassword(currentPassword, user.email, user.passwordHash)
          if (!valid) return { success: false, error: 'Kata sandi saat ini salah.' }
        }

        if (newPassword.length < 8) {
          return { success: false, error: 'Kata sandi baru minimal 8 karakter.' }
        }

        const passwordHash = await hashPassword(newPassword, user.email)
        await userRepo.update(user.id, { passwordHash })
        set({ user: { ...user, passwordHash } })
        return { success: true }
      },

      deleteAccount: async () => {
        const { user } = get()
        if (!user) return
        await userRepo.delete(user.id)
        set({ user: null, isAuthenticated: false })
      },
    }),
    {
      name: AUTH_KEY,
      storage: createJSONStorage(() => authStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        rememberMe: state.rememberMe,
      }),
    },
  ),
)
