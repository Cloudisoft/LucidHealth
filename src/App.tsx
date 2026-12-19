import { Suspense, lazy, useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Nav } from './components/Nav'
import { Hud } from './components/Hud'
import { ScrollDirector } from './components/ScrollDirector'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Home } from './pages/Home'
import { SpecialtyPage } from './pages/SpecialtyPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { TermsPage } from './pages/TermsPage'
import { CompliancePage } from './pages/CompliancePage'
import { SectionPage } from './pages/SectionPage'
import { SiteFooter } from './components/SiteFooter'
import { NotFound } from './pages/NotFound'
import { hasWebGL, prefersReducedMotion } from './lib/quality'
import { ui, useUI } from './lib/store'

// three.js + the scene load after first paint, in their own chunk
const Experience = lazy(() => import('./three/Experience'))

function useReducedMotion() {
  const [r, setR] = useState(prefersReducedMotion)
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setR(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return r
}

export default function App() {
  const reduced = useReducedMotion()
  const webgl = useUI((s) => s.webgl)
  const [mount3d, setMount3d] = useState(false)
  const { pathname } = useLocation()
  const immersive = !['/privacy', '/terms', '/compliance'].includes(pathname) && !pathname.startsWith('/404')

  useEffect(() => {
    if (!hasWebGL() || new URLSearchParams(location.search).has('no3d')) { ui.set({ webgl: 'off' }); return }
    // let the HTML paint first, then start the 3D world
    const id = requestAnimationFrame(() => setMount3d(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const show3d = mount3d && immersive && webgl !== 'failed' && webgl !== 'off'

  return (
    <>
      <div className="fallback-bg fixed inset-0" aria-hidden="true" />
      {show3d && (
        <ErrorBoundary onError={() => ui.set({ webgl: 'failed' })} fallback={null}>
          <Suspense fallback={null}>
            <div className={`fixed inset-0 transition-opacity duration-[1400ms] ${webgl === 'ok' ? 'opacity-100' : 'opacity-0'}`}>
              <Experience reduced={reduced} />
            </div>
          </Suspense>
        </ErrorBoundary>
      )}
      {show3d && webgl === 'ok' && <Hud />}
      <ScrollDirector reduced={reduced} />
      <Nav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/services" element={<SectionPage key="services" section="services" />} />
        <Route path="/revenue-cycle" element={<SectionPage key="revenue-cycle" section="revenue-cycle" />} />
        <Route path="/specialties" element={<SectionPage key="specialties" section="specialties" />} />
        <Route path="/accident-injury-billing" element={<SectionPage key="accident-injury-billing" section="accident-injury-billing" />} />
        <Route path="/about" element={<SectionPage key="about" section="about" />} />
        <Route path="/contact" element={<SectionPage key="contact" section="contact" />} />
        <Route path="/specialties/:slug" element={<SpecialtyPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/compliance" element={<CompliancePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <SiteFooter />
    </>
  )
}
