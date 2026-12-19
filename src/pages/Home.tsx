import { useEffect, useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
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

const META: Record<string, { title: string; description: string }> = {
  home: { title: 'Lucid Health | Medical Billing, Coding & Revenue Cycle Management', description: 'Lucid Health provides medical billing, coding and revenue cycle management for independent practices, clinics and specialty groups across the United States.' },
  services: { title: 'Medical Billing & RCM Services | Lucid Health', description: 'Eligibility, prior authorization, coding, claims, payment posting, denial management, AR recovery, MVA and workers’ comp billing, reporting and audits. Full cycle or à la carte.' },
  'revenue-cycle': { title: 'The Revenue Cycle We Manage | Lucid Health', description: 'Access, coding, claims, payments, AR & denials and reporting: six connected stages of medical revenue cycle management.' },
  specialties: { title: 'Specialties We Support | Lucid Health', description: 'Medical billing for physical therapy, chiropractic and pain management practices, multi-specialty groups and more.' },
  'accident-injury-billing': { title: 'MVA & Workers’ Comp Billing | Lucid Health', description: 'Motor vehicle accident and workers’ compensation cases involve different carriers, documentation and timelines. Lucid Health gives these cases their own workflow.' },
  about: { title: 'About Lucid Health | Medical Billing for Independent Practices', description: 'Medical billing, coding, AR recovery and revenue cycle management for healthcare providers across the United States.' },
  contact: { title: 'Request a Billing Audit | Lucid Health', description: 'See where your revenue is getting stuck. Ask Lucid Health to review how your revenue cycle runs today.' },
}

export function Home({ section = 'home' }: { section?: string }) {
  const location = useLocation()
  const meta = META[section] ?? META.home
  useSeo({ ...meta, path: section === 'home' ? '/' : `/${section}` })

  useLayoutEffect(() => { ui.set({ mode: { kind: 'home' } }) }, [])

  useEffect(() => {
    if ((location.state as { noScroll?: boolean } | null)?.noScroll) return
    const first = !sessionStorage.getItem('lh-visited')
    sessionStorage.setItem('lh-visited', '1')
    const id = setTimeout(() => {
      if (section === 'home' && !location.hash) return
      scrollToSection(location.hash ? location.hash.slice(1) : section, !first)
    }, 60)
    return () => clearTimeout(id)
  }, [section, location.key, location.hash, location.state])

  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 300)
    return () => clearTimeout(t)
  }, [])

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
