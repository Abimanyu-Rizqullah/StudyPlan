import { Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { MobileShell } from '@/components/layout'
import { useAuthStore, useSettingsStore } from '@/state'
import { ROUTES } from '@/constants/routes'

// Layout
import { Layout } from './Layout'

// Auth & onboarding — diperlukan pada muatan pertama (rute masuk).
import { OnboardingScreen } from '@/features/onboarding/OnboardingScreen'
import { LoginScreen } from '@/features/auth/LoginScreen'
import { RegisterScreen } from '@/features/auth/RegisterScreen'
import { ForgotPasswordScreen } from '@/features/auth/ForgotPasswordScreen'

// Layar: beranda & autentikasi langsung, sisanya lazy (lihat ./screens).
import {
  AccountSecurityScreen,
  AlarmScreen,
  AppearanceScreen,
  AppIntegrationsScreen,
  BadgeDetailScreen,
  CalendarScreen,
  FocusHubScreen,
  FocusSessionScreen,
  HelpSupportScreen,
  HomeScreen,
  IpkSimulatorScreen,
  LegalScreen,
  NotificationsAlarmsScreen,
  PlaceholderScreen,
  ProfileScreen,
  StudyFocusPreferencesScreen,
  TaskFormScreen,
  TasksScreen,
} from './screens'

/** Bungkus layar lazy dengan Suspense agar transisi rute tetap mulus. */
function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<FullScreenLoader />}>{children}</Suspense>
}

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)]">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
        role="status"
        aria-label="Memuat"
      />
    </div>
  )
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  const { settings, isLoading: settingsLoading } = useSettingsStore()

  if (settingsLoading) return <FullScreenLoader />

  if (!isAuthenticated) {
    const needsOnboarding = settings ? !settings.hasCompletedOnboarding : false
    return <Navigate to={needsOnboarding ? ROUTES.onboarding : ROUTES.login} replace />
  }

  // Guard onboarding: pengguna yang sudah masuk tetapi belum menyelesaikan
  // onboarding diarahkan ke /onboarding terlebih dahulu.
  if (settings && !settings.hasCompletedOnboarding) {
    return <Navigate to={ROUTES.onboarding} replace />
  }

  return <>{children}</>
}

/** Halaman untuk tamu (masuk/daftar/lupa sandi). */
function GuestRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  const { settings, isLoading: settingsLoading } = useSettingsStore()

  if (settingsLoading) return <FullScreenLoader />

  if (isAuthenticated) {
    const needsOnboarding = settings ? !settings.hasCompletedOnboarding : false
    return <Navigate to={needsOnboarding ? ROUTES.onboarding : ROUTES.home} replace />
  }

  return <>{children}</>
}

/** Onboarding boleh diakses sebelum maupun sesudah masuk (untuk "Ulangi Onboarding"). */
function OnboardingRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  const { settings, isLoading: settingsLoading } = useSettingsStore()

  if (settingsLoading) return <FullScreenLoader />

  // Tamu yang sudah menyelesaikan onboarding tidak perlu melihatnya lagi → /login.
  if (!isAuthenticated && settings?.hasCompletedOnboarding) {
    return <Navigate to={ROUTES.login} replace />
  }

  // Pengguna yang sudah masuk & sudah menyelesaikan onboarding → beranda.
  if (isAuthenticated && settings?.hasCompletedOnboarding) {
    return <Navigate to={ROUTES.home} replace />
  }

  return <>{children}</>
}

export const router = createBrowserRouter(
  [
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        path: 'onboarding',
        element: (
          <OnboardingRoute>
            <OnboardingScreen />
          </OnboardingRoute>
        ),
      },
      {
        path: 'login',
        element: (
          <GuestRoute>
            <LoginScreen />
          </GuestRoute>
        ),
      },
      {
        path: 'register',
        element: (
          <GuestRoute>
            <RegisterScreen />
          </GuestRoute>
        ),
      },
      {
        path: 'forgot-password',
        element: (
          <GuestRoute>
            <ForgotPasswordScreen />
          </GuestRoute>
        ),
      },
      {
        path: 'privacy',
        element: (
          <Lazy>
            <MobileShell hideNav>
              <LegalScreen kind="privacy" />
            </MobileShell>
          </Lazy>
        ),
      },
      {
        path: 'terms',
        element: (
          <Lazy>
            <MobileShell hideNav>
              <LegalScreen kind="terms" />
            </MobileShell>
          </Lazy>
        ),
      },
      {
        path: '',
        element: (
          <ProtectedRoute>
            <MobileShell>
              <HomeScreen />
            </MobileShell>
          </ProtectedRoute>
        ),
      },
      {
        path: 'calendar',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell>
                <CalendarScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'tasks',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell>
                <TasksScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'tasks/new',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <TaskFormScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'tasks/:id',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <TaskFormScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'focus',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell>
                <FocusHubScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'focus/session',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <FocusSessionScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'badges/:id',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <BadgeDetailScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'ipk-simulator',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <IpkSimulatorScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'alarm',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <AlarmScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'alarm/:taskId',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <AlarmScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell>
                <ProfileScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile/account',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <AccountSecurityScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile/notifications',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <NotificationsAlarmsScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile/integrations',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <AppIntegrationsScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile/appearance',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <AppearanceScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile/study-focus',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <StudyFocusPreferencesScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile/help',
        element: (
          <ProtectedRoute>
            <Lazy>
              <MobileShell hideNav>
                <HelpSupportScreen />
              </MobileShell>
            </Lazy>
          </ProtectedRoute>
        ),
      },
      {
        path: '*',
        element: (
          <Lazy>
            <MobileShell hideNav>
              <PlaceholderScreen
                title="Halaman Tidak Ditemukan"
                description="Tautan yang Anda buka tidak tersedia. Kembali ke beranda untuk melanjutkan."
              />
            </MobileShell>
          </Lazy>
        ),
      },
    ],
  },
  ],
  {
    // Base path router = base path build (Vite). Di GitHub Pages berisi
    // '/StudyPlan/' agar route tidak salah tangkap oleh catch-all 404.
    // Di lokal/host root nilainya '/' yang dinormalkan menjadi tanpa basename.
    basename: import.meta.env.BASE_URL,
  },
)