/**
 * Specialties. Source documents confirm support for Physical Therapy, Chiropractic
 * and Pain Management ("Specialties we support"), plus "Multi-specialty & more".
 * The planning document lists further specialties as *targets*; they stay hidden
 * (`supported: false`) until Lucid Health confirms it genuinely supports them.
 * Setting `supported: true` automatically adds the specialty to the site and
 * creates its page at /specialties/<slug>.
 */
export interface Specialty {
  slug: string
  name: string
  supported: boolean
  /** Visual form used in the 3D world */
  form: 'ribbon' | 'column' | 'waves' | 'constellation'
  tone: string
  lede: string
  context: string[]
  focus: string[]
  injury: boolean
}

export const specialties: Specialty[] = [
  {
    slug: 'physical-therapy',
    name: 'Physical Therapy',
    supported: true,
    form: 'ribbon',
    tone: 'Movement',
    lede: 'Billing support for physical therapy practices, from eligibility and authorizations through claims, payments and follow-up.',
    context: [
      'Therapy care often runs across many visits, which puts steady pressure on eligibility checks, authorization tracking and timely claims.',
      'Many therapy practices also treat patients recovering from auto accidents or work injuries, whose claims follow a different path.',
    ],
    focus: ['Eligibility & benefits verification', 'Prior authorization', 'Medical coding', 'Claim submission & tracking', 'Denial management & appeals', 'AR follow-up & recovery'],
    injury: true,
  },
  {
    slug: 'chiropractic',
    name: 'Chiropractic',
    supported: true,
    form: 'column',
    tone: 'Alignment',
    lede: 'Billing support for chiropractic clinics, with a dedicated workflow for auto accident and workers’ compensation cases.',
    context: [
      'Chiropractic clinics balance routine visits with a meaningful share of injury cases, each with its own carrier, documentation and timeline.',
      'Clear coverage checks up front and steady follow-up afterwards keep both kinds of claims moving.',
    ],
    focus: ['Eligibility & benefits verification', 'Medical coding', 'Claim submission & tracking', 'MVA billing', 'Workers’ compensation billing', 'Payment posting (ERA / EOB)'],
    injury: true,
  },
  {
    slug: 'pain-management',
    name: 'Pain Management',
    supported: true,
    form: 'waves',
    tone: 'Calm',
    lede: 'Billing support for pain management practices, from authorizations and coding to denials, appeals and aged AR.',
    context: [
      'Pain management care can involve authorization requirements and detailed coding, where small gaps lead to denials.',
      'Injury-related patients add auto and workers’ compensation carriers to the mix.',
    ],
    focus: ['Prior authorization', 'Medical coding', 'Denial management & appeals', 'AR follow-up & recovery', 'MVA billing', 'Reporting & analytics'],
    injury: true,
  },
  { slug: 'primary-care', name: 'Primary Care', supported: false, form: 'constellation', tone: '', lede: '', context: [], focus: [], injury: false },
  { slug: 'mental-behavioral-health', name: 'Mental & Behavioral Health', supported: false, form: 'constellation', tone: '', lede: '', context: [], focus: [], injury: false },
  { slug: 'orthopedics', name: 'Orthopedics', supported: false, form: 'constellation', tone: '', lede: '', context: [], focus: [], injury: true },
  { slug: 'cardiology', name: 'Cardiology', supported: false, form: 'constellation', tone: '', lede: '', context: [], focus: [], injury: false },
  { slug: 'dermatology', name: 'Dermatology', supported: false, form: 'constellation', tone: '', lede: '', context: [], focus: [], injury: false },
  { slug: 'podiatry', name: 'Podiatry', supported: false, form: 'constellation', tone: '', lede: '', context: [], focus: [], injury: false },
  { slug: 'occupational-therapy', name: 'Occupational Therapy', supported: false, form: 'constellation', tone: '', lede: '', context: [], focus: [], injury: false },
]

export const supportedSpecialties = specialties.filter((s) => s.supported)
export const getSpecialty = (slug: string) => supportedSpecialties.find((s) => s.slug === slug)

export const specialtiesCopy = {
  eyebrow: 'Chapter 06 — Specialties we support',
  title: 'Built around how your specialty *actually bills.*',
  body: 'We support physical therapy, chiropractic and pain management practices, along with multi-specialty groups and more.',
  more: 'Multi-specialty & more',
  moreBody: 'Running a different specialty or a multi-specialty group? Tell us how your practice bills and we’ll tell you plainly whether we’re a fit.',
  generalNote: 'Descriptions are general and are not measurements of any specific practice.',
}
