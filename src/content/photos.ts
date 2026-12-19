/**
 * Clinical photography. These four images come from the Lucid Health company profile.
 * Before publishing, scripts/clean-photos.py blanks the computer screens (they showed
 * patient-record-like data) and removes a third-party practice logo and a staff name badge.
 *
 * To add or replace a photo: put <name>-900.webp and <name>-1600.webp in public/img
 * (scripts/prepare-photos.mjs makes both) and add an entry here with honest alt text.
 */
export interface Photo { src: string; alt: string; position?: string }

export const photos = {
  physicianReview: { src: 'physician-review', alt: 'A physician in a white coat reviewing paperwork at her desk', position: '40% 40%' },
  billingSpecialist: { src: 'billing-specialist', alt: 'A billing specialist wearing a headset, working at two computer monitors', position: '30% 50%' },
  physicalTherapy: { src: 'physical-therapy', alt: 'A physical therapist guiding a patient through a knee stretch on a treatment table', position: '50% 55%' },
  frontDesk: { src: 'front-desk', alt: 'A front-desk coordinator smiling on the phone at a clinic reception desk', position: '70% 40%' },
} satisfies Record<string, Photo>
