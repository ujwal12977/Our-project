import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { DataProvider } from './contexts/DataContext'
import { ToastProvider } from './contexts/ToastContext'
import { AppShell } from './components/AppShell'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { BrandMark } from './components/Doodles'

const ResourcesPage = lazy(() =>
  import('./pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })),
)
const NotesPage = lazy(() => import('./pages/NotesPage').then((m) => ({ default: m.NotesPage })))
const LettersPage = lazy(() =>
  import('./pages/LettersPage').then((m) => ({ default: m.LettersPage })),
)
const BucketListPage = lazy(() =>
  import('./pages/BucketListPage').then((m) => ({ default: m.BucketListPage })),
)
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
)
const TimelinePage = lazy(() =>
  import('./pages/TimelinePage').then((m) => ({ default: m.TimelinePage })),
)
const FavouritesPage = lazy(() =>
  import('./pages/FavouritesPage').then((m) => ({ default: m.FavouritesPage })),
)
const SearchPage = lazy(() => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage })))
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)

function PageFallback() {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-2 text-[#8c786e]">
      <span className="animate-pulse text-3xl">🌸</span>
      <p className="font-hand text-2xl font-bold">Turning the page...</p>
    </div>
  )
}

function ProtectedApp() {
  const { isReady, isAuthenticated } = useAuth()

  if (!isReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <BrandMark size="lg" />
        <p className="font-hand text-2xl font-bold text-[#6d5e57]">Opening Our Little World...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/study" element={<ResourcesPage section="study" />} />
          <Route path="/reading" element={<ResourcesPage section="reading" />} />
          <Route path="/websites" element={<ResourcesPage section="websites" />} />
          <Route path="/drive" element={<ResourcesPage section="drive" />} />
          <Route path="/notes" element={<NotesPage space="notes" />} />
          <Route path="/random" element={<NotesPage space="random" />} />
          <Route path="/letters" element={<LettersPage />} />
          <Route path="/bucket-list" element={<BucketListPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/timeline" element={<TimelinePage />} />
          <Route path="/favourites" element={<FavouritesPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <DataProvider>
            <ProtectedApp />
          </DataProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
