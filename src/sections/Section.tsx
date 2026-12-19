import type { ReactNode } from 'react'

/**
 * A stop on the journey. `world` tells the camera which 3D world belongs here.
 * Content sits in a column beside the 3D focus on wide screens and below it
 * on phones (where the world is framed in the upper part of the screen).
 */
export function Section({ id, world, side = 'left', children, labelledBy, className = '', tall = false }: {
  id: string; world: number; side?: 'left' | 'right'; children: ReactNode; labelledBy?: string; className?: string; tall?: boolean
}) {
  return (
    <section
      id={id}
      data-world={world}
      aria-labelledby={labelledBy}
      className={`relative flex ${tall ? 'min-h-[150svh]' : 'min-h-[100svh]'} items-start px-5 pb-20 pt-[42svh] sm:px-10 md:pt-[34svh] lg:items-center lg:px-[7vw] lg:py-28 ${className}`}
    >
      <div className={`relative z-10 w-full max-w-[34rem] ${side === 'right' ? 'lg:ml-auto lg:mr-[4vw]' : ''}`}>{children}</div>
    </section>
  )
}
