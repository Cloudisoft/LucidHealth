import { company, verified } from './company'

/** Sections of the home journey, in scroll order. `world` indexes the 3D world the camera visits. */
export const sections = [
  { id: 'home', label: 'Home', path: '/', world: 0 },
  { id: 'visit', label: 'The visit', path: '/#visit', world: 1 },
  { id: 'challenge', label: 'The challenge', path: '/#challenge', world: 2 },
  { id: 'clarity', label: 'Clarity', path: '/#clarity', world: 3 },
  { id: 'revenue-cycle', label: 'Revenue cycle', path: '/revenue-cycle', world: 4 },
  { id: 'services', label: 'Services', path: '/services', world: 5 },
  { id: 'specialties', label: 'Specialties', path: '/specialties', world: 6 },
  { id: 'accident-injury-billing', label: 'Accident & injury', path: '/accident-injury-billing', world: 7 },
  { id: 'trust', label: 'Data protection', path: '/#trust', world: 8 },
  { id: 'about', label: 'About', path: '/about', world: 9 },
  { id: 'contact', label: 'Contact', path: '/contact', world: 10 },
] as const

export type SectionId = (typeof sections)[number]['id']

export const navLinks: { label: string; to: string; section: SectionId }[] = [
  { label: 'Home', to: '/', section: 'home' },
  { label: 'Services', to: '/services', section: 'services' },
  { label: 'Revenue Cycle', to: '/revenue-cycle', section: 'revenue-cycle' },
  { label: 'Specialties', to: '/specialties', section: 'specialties' },
  { label: 'Accident & Injury Billing', to: '/accident-injury-billing', section: 'accident-injury-billing' },
  { label: 'About', to: '/about', section: 'about' },
  { label: 'Contact', to: '/contact', section: 'contact' },
]

export const cta = {
  primary: verified.freeAudit ? 'Request a free billing audit' : 'Request a billing audit',
  secondary: 'Explore our services',
}

export const hero = {
  eyebrow: 'Medical billing · Coding · AR recovery · Revenue cycle management',
  lines: ['Get paid for', 'the care', 'you deliver.'],
  body: 'Lucid Health provides medical billing, coding and revenue cycle management for independent practices, clinics and specialty groups across the United States. We handle the billing so your team can focus on patients.',
}

export const film = {
  eyebrow: 'In thirty seconds',
  title: 'What we do, *from visit to payment.*',
  body: 'One patient visit, followed through the revenue cycle we manage for your practice.',
  transcript: [
    'Every patient visit starts a journey: coverage checks, coding, claims, payments, denials and follow-up.',
    '01 Access: eligibility and benefits verified; prior authorizations submitted, tracked and followed up.',
    '02 Coding: accurate CPT, ICD-10 and HCPCS coding to payer requirements.',
    '03 Claims: coverage, coding and claim details checked before submission, then tracked through payer processing.',
    '04 Payments and 05 AR & denials: payments posted and reconciled; denials worked back to the root cause, corrected and appealed; open balances followed up.',
    '06 Reporting: KPI reports on collections, AR and denials, so the same problems don’t repeat.',
    'Get paid for the care you deliver. Request a billing audit.',
  ],
  note: 'Illustrative animation. Statuses and network shapes are not data from any practice.',
}

export const visit = {
  eyebrow: 'Chapter 01 — The visit',
  title: 'Every patient visit creates a journey *beyond the exam room.*',
  body: 'Behind each appointment sits an invisible system: coverage checks, coding, claims, payer processing, payments, denials, receivables and reporting. Lucid Health works in that system so your team can stay with the patient.',
}

export const challenge = {
  eyebrow: 'Chapter 02 — The challenge',
  title: 'Where practice revenue *gets stuck.*',
  body: 'Coverage gaps, missed authorizations, denied claims and balances nobody has time to chase can create friction throughout the revenue cycle. Most practices don’t lose revenue because of the care they provide. They lose it in the work around it.',
  rows: [
    {
      title: 'Denied and rejected claims',
      problem: 'Every denial costs staff time to find the cause, correct the claim and resubmit or appeal.',
      help: 'We verify coverage and check coding and claim details before submission, then work each denial back to its root cause and appeal where warranted.',
    },
    {
      title: 'Aging receivables',
      problem: 'Balances slip past 60, 90 and 120 days when follow-up falls behind.',
      help: 'Dedicated AR follow-up on a set schedule, including older balances.',
    },
    {
      title: 'Eligibility, authorizations & payer rules',
      problem: 'Requirements change often, and each one adds work to the front office.',
      help: 'Eligibility and benefits verification and prior authorization requests, submitted, tracked and followed up.',
    },
    {
      title: 'Accident & injury cases',
      problem: 'MVA and workers’ comp claims involve different carriers, documentation and timelines.',
      help: 'A dedicated workflow for auto and workers’ compensation billing, from case setup to payment follow-up.',
    },
    {
      title: 'Limited reporting visibility',
      problem: 'Without clear reports it’s hard to see where revenue is stuck.',
      help: 'Reporting and analytics with KPI reports on collections, AR and denials.',
    },
  ],
  disclaimer: 'These are common industry challenges described in general terms. They are not measurements of any specific practice.',
}

export const clarity = {
  eyebrow: 'Chapter 03 — The shift',
  title: 'Bring clarity to your revenue cycle.',
  body: 'Lucid Health helps healthcare providers manage billing, coding, claims, receivables and revenue cycle operations through structured, connected processes.',
  points: ['Structured', 'Connected', 'Visible'],
}

export interface StageItem { name: string; body: string }
export interface Stage { n: number; key: string; title: string; summary: string; items: StageItem[] }

export const cycle = {
  eyebrow: 'Chapter 04 — The revenue cycle we manage',
  title: 'Six stages. *One connected process.*',
  body: 'Choose any stage to see what happens there. Each one hands clean work to the next.',
  loop: 'What we learn in reporting feeds back into the front end, so the same problems don’t repeat.',
  stages: [
    {
      n: 1, key: 'access', title: 'Access', summary: 'Eligibility verification and prior authorization.',
      items: [
        { name: 'Eligibility & benefits', body: 'Coverage, copays and deductibles checked before the visit.' },
        { name: 'Prior authorization', body: 'Requests submitted, tracked and followed up.' },
      ],
    },
    {
      n: 2, key: 'coding', title: 'Coding', summary: verified.chargeEntry ? 'Medical coding and charge entry.' : 'Medical coding to payer requirements.',
      items: [
        { name: 'Medical coding', body: 'Accurate CPT, ICD-10 and HCPCS coding to payer requirements.' },
        ...(verified.chargeEntry ? [{ name: 'Charge entry', body: 'Timely charges with documentation checks.' }] : []),
      ],
    },
    {
      n: 3, key: 'claims', title: 'Claims', summary: 'Claim preparation, submission and tracking.',
      items: [
        { name: 'Claim preparation', body: 'Coverage, coding and claim details checked before submission.' },
        verified.claimScrubbing
          ? { name: 'Claim scrubbing & submission', body: 'Edits applied before claims go out, then tracked until paid.' }
          : { name: 'Submission & tracking', body: 'Claims submitted and tracked through payer processing.' },
      ],
    },
    {
      n: 4, key: 'payments', title: 'Payments', summary: 'ERA / EOB posting and payment reconciliation.',
      items: [
        { name: 'Payment posting (ERA / EOB)', body: 'Remittances posted and reconciled.' },
        ...(verified.underpaymentAnalysis ? [{ name: 'Underpayment review', body: 'Payments checked against contracted rates.' }] : []),
      ],
    },
    {
      n: 5, key: 'ar', title: 'AR & Denials', summary: 'Follow-up, denial management, appeals and aged AR.',
      items: [
        { name: 'Denial management & appeals', body: 'Root-cause fixes, corrected claims and written appeals.' },
        { name: 'AR follow-up & recovery', body: 'Steady follow-up on open balances, including aged AR.' },
      ],
    },
    {
      n: 6, key: 'reporting', title: 'Reporting', summary: 'KPI reports, audits and revenue cycle visibility.',
      items: [
        { name: 'Reporting & analytics', body: 'KPI reports on collections, AR and denials.' },
        { name: 'Billing & RCM audits', body: 'A review of your process, coding and workflow.' },
      ],
    },
  ] as Stage[],
}

export interface ServiceLine { name: string; body: string }
export interface ServiceGroup { n: string; key: string; title: string; form: string; lines: ServiceLine[] }

const line = (on: boolean, l: ServiceLine) => (on ? [l] : [])

export const services = {
  eyebrow: 'Chapter 05 — Services',
  title: 'Everything between the visit *and the payment.*',
  body: 'Choose the full revenue cycle or only the pieces you need. Each service can stand alone or work as part of one connected process.',
  alaCarte: {
    label: 'Full cycle or à la carte',
    body: 'Your entire revenue cycle, or only the areas you choose.',
    audit: verified.freeAudit ? 'Not sure where to start? Begin with a free billing audit.' : 'Not sure where to start? Begin with a billing and RCM audit.',
  },
  groups: [
    {
      n: '01', key: 'access', title: 'Front end & patient access', form: 'Gateway',
      lines: [
        { name: 'Eligibility & benefits verification', body: 'Coverage, copays and deductibles checked before the visit.' },
        { name: 'Prior authorization', body: 'Requests submitted, tracked and followed up.' },
        { name: 'Provider credentialing', body: 'Payer enrollment and re-credentialing.' },
        { name: 'Front desk support', body: 'Remote help with front-office and patient tasks.' },
      ],
    },
    {
      n: '02', key: 'coding', title: 'Coding & claims', form: 'Lattice',
      lines: [
        { name: 'Medical coding', body: 'Accurate CPT, ICD-10 and HCPCS coding to payer requirements.' },
        ...line(verified.chargeEntry, { name: 'Charge entry', body: 'Timely charges with documentation checks.' }),
        { name: 'Claim preparation', body: 'Coverage, coding and claim details checked before submission.' },
        verified.claimScrubbing
          ? { name: 'Claim scrubbing, submission & tracking', body: 'Edits applied before claims go out, then tracked until paid.' }
          : { name: 'Claim submission & tracking', body: 'Claims submitted and tracked through payer processing.' },
      ],
    },
    {
      n: '03', key: 'payments', title: 'Payments & recovery', form: 'Flow',
      lines: [
        { name: 'Payment posting (ERA / EOB)', body: 'Electronic and manual remittances posted and reconciled.' },
        { name: 'Denial management & appeals', body: 'Root-cause fixes, corrected claims and written appeals.' },
        { name: 'AR follow-up & recovery', body: 'Steady follow-up on open balances, including aged AR.' },
        { name: 'Patient billing', body: 'Clear statements and courteous patient support.' },
        ...line(verified.underpaymentAnalysis, { name: 'Underpayment & contract analysis', body: 'Payments checked against contracted rates.' }),
      ],
    },
    {
      n: '04', key: 'insight', title: 'Specialty billing & insight', form: 'Prism',
      lines: [
        { name: 'Motor vehicle accident billing', body: 'Case-based billing for motor vehicle accident claims.' },
        { name: 'Workers’ compensation billing', body: 'Claims for work-related injuries, handled to carrier requirements.' },
        { name: 'Reporting & analytics', body: 'Regular KPI reports on collections, AR and denials.' },
        { name: 'Billing & RCM audits', body: 'A review of your process, coding and workflow.' },
      ],
    },
  ] as ServiceGroup[],
}

export const injury = {
  eyebrow: 'Chapter 07 — Specialty billing',
  title: 'Accident & injury billing, without the guesswork.',
  body: 'Motor vehicle accident and workers’ compensation cases involve different carriers, documentation and timelines. Lucid Health gives these cases their own workflow.',
  workflow: 'A dedicated workflow for auto and workers’ compensation billing, from case setup to payment follow-up.',
  why: [
    { title: 'Different payers', body: 'Auto carriers, no-fault plans and workers’ comp carriers, not just health plans.' },
    { title: 'Case-based', body: 'Each patient case needs its own setup, tracking and documentation.' },
    { title: 'State rules', body: 'Requirements and fee schedules vary by state.' },
    { title: 'Longer cycles', body: 'Payment can take longer, so follow-up must be organized and persistent.' },
  ],
  steps: [
    { title: 'Case setup & coverage check', body: 'Confirm the carrier, claim details and billing requirements.' },
    { title: 'Documentation tracking', body: 'Records and supporting documents organized for each case.' },
    { title: 'Claim submission', body: 'Claims sent to the correct carrier in the correct format.' },
    { title: 'Follow-up, denials & appeals', body: 'We stay on open claims until they are resolved.' },
    { title: 'Case-level reporting', body: 'See what has been billed, paid and is still open.' },
  ],
  whoHelps: 'Physical therapy, chiropractic, pain management and orthopedic practices, and any practice that treats injury patients.',
}

export const trust = {
  eyebrow: 'Chapter 08 — Data protection',
  title: 'Your patients’ information deserves *a responsible process.*',
  body: 'Billing work touches protected health information. How it is accessed, shared and safeguarded should be agreed in writing before any work starts, and we expect every practice to ask.',
  formNote: 'Please don’t include patient information in this form.',
  practices: [
    { key: 'baaBeforePhi', title: 'Business Associate Agreement first', body: 'A BAA is signed before any PHI is accessed.' },
    { key: 'roleBasedAccess', title: 'Role-based access', body: 'Each role can reach only what it requires.' },
    { key: 'encryptedConnections', title: 'Encrypted connections', body: 'Data moves over encrypted connections.' },
    { key: 'secureRemoteAccess', title: 'Secure remote access', body: 'Work happens through secure VPN / remote access.' },
    { key: 'teamNdas', title: 'Team confidentiality', body: 'Every team member signs an NDA.' },
  ] as { key: keyof typeof verified.security; title: string; body: string }[],
}

export const payers = {
  list: ['Medicare', 'Medicaid', 'Medicare Advantage', 'TRICARE', 'Blue Cross Blue Shield', 'UnitedHealthcare', 'Aetna', 'Cigna', 'Humana', 'Auto insurance', 'Workers’ compensation'],
  note: 'Payer names describe billing experience only and do not indicate partnership or endorsement.',
}

export const about = {
  eyebrow: 'Chapter 09 — About Lucid Health',
  title: 'A billing partner built for *independent practices.*',
  body: [
    'Lucid Health provides medical billing, coding, AR recovery and revenue cycle management for healthcare providers across the United States.',
    'We work with independent physicians, private practices, small and medium-sized clinics and multi-specialty groups, with particular focus on physical therapy, chiropractic and pain management, and a dedicated workflow for motor vehicle accident and workers’ compensation billing.',
    'Engage us for the full revenue cycle, or only the pieces you need.',
  ],
  serve: ['Independent physicians', 'Private medical practices', 'Small & medium-sized clinics', 'Multi-specialty medical groups'],
}

export const audit = {
  eyebrow: 'Chapter 10 — Your first step',
  title: 'See where your revenue is getting stuck.',
  body: `Before you commit to anything, our team can review how your revenue cycle runs today. You’ll see what’s working, what isn’t, and where money may be held up.${verified.freeAudit ? ' No cost and no obligation.' : ''}`,
  looksAt: [
    'Denial patterns and root causes',
    'AR aging and stuck balances',
    'Coding and charge-capture gaps',
    'Eligibility & prior-auth workflow',
    'Payment posting and underpayments',
    'Clearly prioritized next steps',
  ],
  steps: ['Tell us about your practice', 'Agree how limited access is shared', 'Receive your audit findings'],
}

export const footer = {
  line: 'Lucid Health | Medical Billing & RCM',
  scope: 'Medical billing and revenue cycle management for US healthcare providers.',
}

export { company, verified }
