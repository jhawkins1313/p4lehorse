'use client'

import { createContext, useContext, useId, useState } from 'react'

/**
 * Players for an album list. Twenty records means twenty third party documents,
 * so none of them is requested until its button is pressed, and pressing one
 * takes the last one off the page. That also stops two records playing at once.
 */
const Playing = createContext<{
  current: string | null
  setCurrent: (id: string | null) => void
}>({ current: null, setCurrent: () => {} })

export const OnePlayerAtATime = ({ children }: { children: React.ReactNode }) => {
  const [current, setCurrent] = useState<string | null>(null)
  return <Playing.Provider value={{ current, setCurrent }}>{children}</Playing.Provider>
}

export const ListPlayer = ({
  id,
  src,
  title,
  service,
}: {
  id: string
  src: string
  /** "Fear Not by LIGHT" */
  title: string
  service: 'Bandcamp' | 'YouTube Music'
}) => {
  const { current, setCurrent } = useContext(Playing)
  const frameId = useId()
  const open = current === id
  const youtube = service === 'YouTube Music'

  return (
    <div className="ph-listen">
      {/* The button stays put when the player opens. Swapping one for the other
          would drop keyboard focus back to the top of the page. */}
      <button
        type="button"
        className="ph-btn ph-btn--ghost ph-listen__button"
        aria-expanded={open}
        aria-controls={open ? frameId : undefined}
        aria-label={`${open ? 'Close player' : 'Play here'}: ${title}`}
        onClick={() => setCurrent(open ? null : id)}
      >
        <svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true">
          <path d={open ? 'M0 1h12v12H0z' : 'M0 0l12 7-12 7z'} fill="currentColor" />
        </svg>
        {open ? 'Close player' : 'Play here'}
      </button>

      {open && (
        <div
          id={frameId}
          className={`ph-bandcamp__player ph-listen__player${youtube ? ' ph-bandcamp__player--video' : ''}`}
        >
          <iframe
            src={src}
            title={`${title} on ${service}`}
            {...(youtube
              ? {
                  allow:
                    'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
                  allowFullScreen: true,
                  referrerPolicy: 'strict-origin-when-cross-origin' as const,
                }
              : {})}
          />
        </div>
      )}
    </div>
  )
}
