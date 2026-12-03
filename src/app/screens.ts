/**
 * Titik tunggal impor layar aplikasi.
 *
 * Rute sekunder dimuat on-demand (React.lazy) agar bundel awal tetap ramping;
 * beranda & layar autentikasi dimuat langsung karena menjadi rute masuk.
 */

import { lazy } from 'react'

// Main screens
import { HomeScreen } from '@/features/home/HomeScreen'

export { HomeScreen }

const CalendarScreen = lazy(() =>
  import('@/features/calendar/CalendarScreen').then((m) => ({ default: m.CalendarScreen })),
)
const TasksScreen = lazy(() =>
  import('@/features/tasks/TasksScreen').then((m) => ({ default: m.TasksScreen })),
)
const TaskFormScreen = lazy(() =>
  import('@/features/tasks/TaskFormScreen').then((m) => ({ default: m.TaskFormScreen })),
)
const FocusHubScreen = lazy(() =>
  import('@/features/focus/FocusHubScreen').then((m) => ({ default: m.FocusHubScreen })),
)
const FocusSessionScreen = lazy(() =>
  import('@/features/focus/FocusSessionScreen').then((m) => ({ default: m.FocusSessionScreen })),
)
const BadgeDetailScreen = lazy(() =>
  import('@/features/focus/BadgeDetailScreen').then((m) => ({ default: m.BadgeDetailScreen })),
)

/** Simulator IPK & analisis bobot RPS (F-16). */
const IpkSimulatorScreen = lazy(() =>
  import('@/features/ipk/IpkSimulatorScreen').then((m) => ({ default: m.IpkSimulatorScreen })),
)
const AlarmScreen = lazy(() =>
  import('@/features/alarm/AlarmScreen').then((m) => ({ default: m.AlarmScreen })),
)
const ProfileScreen = lazy(() =>
  import('@/features/profile/ProfileScreen').then((m) => ({ default: m.ProfileScreen })),
)

// Settings
const AccountSecurityScreen = lazy(() =>
  import('@/features/settings/AccountSecurityScreen').then((m) => ({
    default: m.AccountSecurityScreen,
  })),
)
const NotificationsAlarmsScreen = lazy(() =>
  import('@/features/settings/NotificationsAlarmsScreen').then((m) => ({
    default: m.NotificationsAlarmsScreen,
  })),
)
const AppIntegrationsScreen = lazy(() =>
  import('@/features/settings/AppIntegrationsScreen').then((m) => ({
    default: m.AppIntegrationsScreen,
  })),
)
const AppearanceScreen = lazy(() =>
  import('@/features/settings/AppearanceScreen').then((m) => ({ default: m.AppearanceScreen })),
)
const StudyFocusPreferencesScreen = lazy(() =>
  import('@/features/settings/StudyFocusPreferencesScreen').then((m) => ({
    default: m.StudyFocusPreferencesScreen,
  })),
)
const HelpSupportScreen = lazy(() =>
  import('@/features/settings/HelpSupportScreen').then((m) => ({ default: m.HelpSupportScreen })),
)

// Misc
const LegalScreen = lazy(() =>
  import('@/features/misc/LegalScreen').then((m) => ({ default: m.LegalScreen })),
)
const PlaceholderScreen = lazy(() =>
  import('@/features/misc/PlaceholderScreen').then((m) => ({ default: m.PlaceholderScreen })),
)

export {
  CalendarScreen,
  TasksScreen,
  TaskFormScreen,
  IpkSimulatorScreen,
  FocusHubScreen,
  FocusSessionScreen,
  BadgeDetailScreen,
  AlarmScreen,
  ProfileScreen,
  AccountSecurityScreen,
  NotificationsAlarmsScreen,
  AppIntegrationsScreen,
  AppearanceScreen,
  StudyFocusPreferencesScreen,
  HelpSupportScreen,
  LegalScreen,
  PlaceholderScreen,
}