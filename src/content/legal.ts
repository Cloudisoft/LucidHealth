import { verified } from './company'
import { trust } from './site'

/**
 * Compliance badges. Each one describes something this website actually does,
 * so it can be shown without further confirmation. Statements about how billing
 * work handles PHI are listed separately and stay hidden until `verified.security`
 * confirms them. Never add "HIPAA certified" — no such official certification exists.
 */
export const badges = [
  { id: 'tls', title: 'HTTPS / TLS encrypted', body: 'Every page and form submission on this website is served over HTTPS with a valid TLS certificate.' },
  { id: 'no-phi', title: 'No PHI through this website', body: 'Our forms are for business enquiries only and ask you not to include patient information. Patient data is exchanged only under a written agreement with your practice.' },
  { id: 'no-trackers', title: 'No advertising trackers', body: 'This website does not set advertising cookies and does not load third-party trackers by default.' },
  { id: 'consent', title: 'Consent-based contact', body: 'We only contact you about the request you send us. We do not sell personal information.' },
] as const

/** Billing-work safeguards confirmed by Lucid Health (empty until verified). */
export const confirmedPractices = trust.practices.filter((p) => verified.security[p.key])

export const legalUpdated = 'December 2026'
