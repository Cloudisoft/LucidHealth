import type { Photo as PhotoData } from '../content/photos'

/** A clinical photo in a glass frame, with optional mono tags over the lower edge. */
export function Photo({ photo, tags = [], className = 'aspect-[16/10]', sizes = '(min-width: 1024px) 34rem, 92vw', eager = false }: {
  photo: PhotoData; tags?: string[]; className?: string; sizes?: string; eager?: boolean
}) {
  return (
    <figure className={`photo-card ${className}`}>
      <img
        src={`/img/${photo.src}-900.webp`}
        srcSet={`/img/${photo.src}-900.webp 900w, /img/${photo.src}-1600.webp 1600w`}
        sizes={sizes}
        alt={photo.alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        width={1600}
        height={900}
        style={{ objectPosition: photo.position }}
      />
      {tags.length > 0 && (
        <figcaption className="absolute bottom-4 left-4 z-[2] flex flex-wrap gap-2" aria-hidden="true">
          {tags.map((t) => <span key={t} className="tag-chip">{t}</span>)}
        </figcaption>
      )}
    </figure>
  )
}
