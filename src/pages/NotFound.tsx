import { useLayoutEffect } from 'react'
import { Link } from 'react-router-dom'
import { ui } from '../lib/store'
import { useSeo } from '../lib/seo'

export function NotFound() {
  useSeo({ title: 'Page not found | Lucid Health', description: 'This page does not exist.', path: '/404' })
  useLayoutEffect(() => { ui.set({ mode: { kind: 'page' } }) }, [])
  return (
    <main id="main" className="relative z-10 flex min-h-[100svh] items-center px-5 sm:px-10 lg:px-[7vw]">
      <div className="scrim max-w-xl">
        <p className="eyebrow">404 · Signal lost</p>
        <h1 className="h-section mt-4">This page isn’t part of the cycle.</h1>
        <p className="lede mt-4">The page you’re looking for doesn’t exist or has moved.</p>
        <div className="mt-8 flex gap-3"><Link to="/" className="btn-primary">Back to home</Link><Link to="/contact" className="btn-ghost">Contact</Link></div>
      </div>
    </main>
  )
}
