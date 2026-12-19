import { useEffect, useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Hero } from '../sections/Hero'
import { Film } from '../sections/Film'
import { Visit, Challenge, Clarity } from '../sections/Story'
import { Cycle } from '../sections/Cycle'
import { Services } from '../sections/Services'
import { Specialties } from '../sections/Specialties'
import { Injury } from '../sections/Injury'
import { Trust } from '../sections/Trust'
import { About } from '../sections/About'
import { Contact } from '../sections/Contact'
import { ui } from '../lib/store'
import { useSeo } from '../lib/seo'
import { scrollToSection } from '../lib/nav'
import { META } from './meta'

export function Home() {
  const location = useLocation()
  useSeo({ ...META.home, path: '/' })

  useLayoutEffect(() => { ui.set({ mode: { kind: 'home' } }) }, [])

  useEffect(() => {
    if ((location.state as { noScroll?: boolean } | null)?.noScroll) return
    const first = !sessionStorage.getItem('lh-visited')
    sessionStorage.setItem('lh-visited', '1')
    const id = setTimeout(() => {
      if (!location.hash) return
      scrollToSection(location.hash.slice(1), !first)
    }, 60)
    return () => clearTimeout(id)
  }, [location.key, location.hash, location.state])

  return (
    <main id="main">
      <Hero />
      <Film />
      <Visit />
      <Challenge />
      <Clarity />
      <Cycle />
      <Services />
      <Specialties />
      <Injury />
      <Trust />
      <About />
      <Contact />
    </main>
  )
}
