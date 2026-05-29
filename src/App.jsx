import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { useMsal } from '@azure/msal-react'
import NavBar from './components/NavBar'
import LoadingFallback from './components/LoadingFallback'
import ProtectedRoute from './components/ProtectedRoute'
import RoleRoute from './components/RoleRoute'
import { ROLES } from './auth/roles'
import { setMsalInstance } from './api/axios'

const Home = lazy(() => import('./pages/Home'))
const StaticText = lazy(() => import('./pages/StaticText'))
const DynamicContent = lazy(() => import('./pages/DynamicContent'))
const ReconciliationBug = lazy(() => import('./pages/ReconciliationBug'))
const Forms = lazy(() => import('./pages/Forms'))
const TranslationAttributes = lazy(() => import('./pages/TranslationAttributes'))
const MixedLanguage = lazy(() => import('./pages/MixedLanguage'))
const Metadata = lazy(() => import('./pages/Metadata'))
const RichContent = lazy(() => import('./pages/RichContent'))
const SsrSimulation = lazy(() => import('./pages/SsrSimulation'))

const PublicPage = lazy(() => import('./pages/PublicPage'))
const PrivatePage = lazy(() => import('./pages/PrivatePage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const UserPage = lazy(() => import('./pages/UserPage'))
const TokenInspector = lazy(() => import('./pages/TokenInspector'))

export default function App() {
  const { instance } = useMsal()

  // Share the MSAL instance with the axios interceptors (which run outside React).
  useEffect(() => {
    setMsalInstance(instance)
  }, [instance])

  return (
    <>
      <NavBar />
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/static-text" element={<StaticText />} />
          <Route path="/dynamic-content" element={<DynamicContent />} />
          <Route path="/reconciliation-bug" element={<ReconciliationBug />} />
          <Route path="/forms" element={<Forms />} />
          <Route path="/translation-attributes" element={<TranslationAttributes />} />
          <Route path="/mixed-language" element={<MixedLanguage />} />
          <Route path="/metadata" element={<Metadata />} />
          <Route path="/rich-content" element={<RichContent />} />
          <Route path="/ssr-simulation" element={<SsrSimulation />} />

          {/* Auth demo routes */}
          <Route path="/public" element={<PublicPage />} />
          <Route
            path="/private"
            element={
              <ProtectedRoute>
                <PrivatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/token-inspector"
            element={
              <ProtectedRoute>
                <TokenInspector />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RoleRoute requiredRole={ROLES.ADMIN}>
                <AdminPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user"
            element={
              <RoleRoute requiredRole={ROLES.USER}>
                <UserPage />
              </RoleRoute>
            }
          />
        </Routes>
      </Suspense>
    </>
  )
}
