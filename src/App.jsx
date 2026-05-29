import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import NavBar from './components/NavBar'
import LoadingFallback from './components/LoadingFallback'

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

export default function App() {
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
        </Routes>
      </Suspense>
    </>
  )
}
