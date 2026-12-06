import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { Toaster } from 'sonner'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { PageLoader } from '@/components/shared/PageLoader'
import { ScrollRestoration } from '@/components/shared/ScrollRestoration'
import { PortfolioContentProvider } from '@/hooks/PortfolioContentProvider'
import { useAppReady } from '@/hooks/useAppReady'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'

const GamePage = lazy(() =>
  import('@/pages/GamePage').then((module) => ({ default: module.GamePage })),
)
const ChessPage = lazy(() =>
  import('@/pages/ChessPage').then((module) => ({ default: module.ChessPage })),
)
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((module) => ({ default: module.LoginPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage').then((module) => ({
    default: module.ForgotPasswordPage,
  })),
)
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage').then((module) => ({
    default: module.ResetPasswordPage,
  })),
)
const AdminLayout = lazy(() =>
  import('@/components/admin/AdminLayout').then((module) => ({
    default: module.AdminLayout,
  })),
)

const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
)
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage })),
)
const AdminMessagesPage = lazy(() =>
  import('@/pages/admin/AdminMessagesPage').then((m) => ({ default: m.AdminMessagesPage })),
)
const AdminChessPage = lazy(() =>
  import('@/pages/admin/AdminChessPage').then((m) => ({ default: m.AdminChessPage })),
)
const AdminChessGamePage = lazy(() =>
  import('@/pages/admin/AdminChessGamePage').then((m) => ({ default: m.AdminChessGamePage })),
)
const AdminScoresPage = lazy(() =>
  import('@/pages/admin/AdminScoresPage').then((m) => ({ default: m.AdminScoresPage })),
)
const AdminNewsletterPage = lazy(() =>
  import('@/pages/admin/AdminNewsletterPage').then((m) => ({ default: m.AdminNewsletterPage })),
)
const AdminGuidePage = lazy(() =>
  import('@/pages/admin/AdminGuidePage').then((m) => ({ default: m.AdminGuidePage })),
)
const AdminContentHubPage = lazy(() =>
  import('@/pages/admin/content/AdminContentHubPage').then((m) => ({
    default: m.AdminContentHubPage,
  })),
)
const AdminEducationPage = lazy(() =>
  import('@/pages/admin/content/AdminEducationPage').then((m) => ({
    default: m.AdminEducationPage,
  })),
)
const AdminExperiencePage = lazy(() =>
  import('@/pages/admin/content/AdminExperiencePage').then((m) => ({
    default: m.AdminExperiencePage,
  })),
)
const AdminProfilePage = lazy(() =>
  import('@/pages/admin/content/AdminProfilePage').then((m) => ({
    default: m.AdminProfilePage,
  })),
)
const AdminProjectsPage = lazy(() =>
  import('@/pages/admin/content/AdminProjectsPage').then((m) => ({
    default: m.AdminProjectsPage,
  })),
)
const AdminSkillsPage = lazy(() =>
  import('@/pages/admin/content/AdminSkillsPage').then((m) => ({ default: m.AdminSkillsPage })),
)

function LazyRoute({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <ErrorBoundary>{children}</ErrorBoundary>
    </Suspense>
  )
}

function AppRoutes() {
  return (
    <ErrorBoundary>
      <ScrollRestoration />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/game"
          element={
            <LazyRoute>
              <GamePage />
            </LazyRoute>
          }
        />
        <Route
          path="/game/chess"
          element={
            <LazyRoute>
              <ChessPage />
            </LazyRoute>
          }
        />
        <Route
          path="/login"
          element={
            <LazyRoute>
              <LoginPage />
            </LazyRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <LazyRoute>
              <ForgotPasswordPage />
            </LazyRoute>
          }
        />
        <Route
          path="/reset-password"
          element={
            <LazyRoute>
              <ResetPasswordPage />
            </LazyRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <LazyRoute>
                <AdminLayout />
              </LazyRoute>
            </ProtectedRoute>
          }
        >
          <Route index element={<LazyRoute><AdminDashboardPage /></LazyRoute>} />
          <Route path="content" element={<LazyRoute><AdminContentHubPage /></LazyRoute>} />
          <Route path="content/profile" element={<LazyRoute><AdminProfilePage /></LazyRoute>} />
          <Route path="content/projects" element={<LazyRoute><AdminProjectsPage /></LazyRoute>} />
          <Route path="content/skills" element={<LazyRoute><AdminSkillsPage /></LazyRoute>} />
          <Route path="content/experience" element={<LazyRoute><AdminExperiencePage /></LazyRoute>} />
          <Route path="content/education" element={<LazyRoute><AdminEducationPage /></LazyRoute>} />
          <Route path="messages" element={<LazyRoute><AdminMessagesPage /></LazyRoute>} />
          <Route path="analytics" element={<LazyRoute><AdminAnalyticsPage /></LazyRoute>} />
          <Route path="scores" element={<LazyRoute><AdminScoresPage /></LazyRoute>} />
          <Route path="chess" element={<LazyRoute><AdminChessPage /></LazyRoute>} />
          <Route path="chess/:id" element={<LazyRoute><AdminChessGamePage /></LazyRoute>} />
          <Route path="newsletter" element={<LazyRoute><AdminNewsletterPage /></LazyRoute>} />
          <Route path="guide" element={<LazyRoute><AdminGuidePage /></LazyRoute>} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ErrorBoundary>
  )
}

function App() {
  const { isExiting, isReady } = useAppReady()

  return (
    <BrowserRouter>
      <PortfolioContentProvider>
        {!isReady && <PageLoader exiting={isExiting} />}
        <AppRoutes />
        <Toaster richColors closeButton position="top-right" />
      </PortfolioContentProvider>
    </BrowserRouter>
  )
}

export default App
