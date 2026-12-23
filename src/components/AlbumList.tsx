import Link from 'next/link'

import { listenUrl, type ListEntry, type ListSection } from '../lib/albumList'
import { bandcampEmbedSrc, formatReleaseDate } from '../lib/site'
import { parseYouTubeRef, youtubeEmbedSrc } from '../lib/youtube'
import { ListPlayer, OnePlayerAtATime } from './ListPlayer'
import { RichText } from './RichText'

const nameOf = (entry: ListEntry): string =>
  [entry.album, entry.artist].filter(Boolean).join(' by ')

/** The player's src and the way out to the record, or neither. */
const listenFor = (entry: ListEntry) => {
  const { player } = entry

  if (player?.platform === 'youtube') {
    const ref = parseYouTubeRef(player.youtubeUrl)
    if (!ref) return null
    return {
      service: 'YouTube Music' as const,
      src: youtubeEmbedSrc(ref, { autoplay: true }),
      out: listenUrl(player),
    }
  }

  if (!player?.albumId) return null
  return {
    service: 'Bandcamp' as const,
    src: bandcampEmbedSrc(player.albumId, player.trackId),
    out: listenUrl(player),
  }
}

const Links = ({ entry, listen }: { entry: ListEntry; listen: ReturnType<typeof listenFor> }) => {
  const name = nameOf(entry)
  const away = [
    listen?.out && { href: listen.out, text: `Listen on ${listen.service}`, name: `: ${name}` },
    entry.spotifyUrl && { href: entry.spotifyUrl, text: 'Spotify', name: `: ${name}` },
  ].filter((link): link is { href: string; text: string; name: string } => Boolean(link))

  if (!entry.reviewSlug && !entry.interviewSlug && !away.length) return null

  // Each label is completed for a screen reader, which can read a page as a list
  // of links and would otherwise hear "Read the review" fifteen times over.
  return (
    <p className="ph-listen__links">
      {entry.reviewSlug && (
        <Link href={`/posts/${entry.reviewSlug}`} aria-label={`Read the review of ${name}`}>
          Read the review
        </Link>
      )}
      {entry.interviewSlug && (
        <Link
          href={`/posts/${entry.interviewSlug}`}
          aria-label={`Read the interview: ${entry.artist}`}
        >
          Read the interview
        </Link>
      )}
      {away.map((link) => (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${link.text}${link.name}`}
        >
          {link.text}
        </a>
      ))}
    </p>
  )
}

const Cover = ({ entry }: { entry: ListEntry }) => {
  const { cover } = entry
  if (!cover?.url) return <div className="ph-cover ph-entry__cover" aria-hidden="true" />

  const card = cover.sizes?.card
  const square = cover.sizes?.square
  const shown = card?.url ? card : cover

  return (
    <img
      className="ph-cover ph-entry__cover"
      src={shown.url}
      {...(card?.url && square?.url
        ? {
            srcSet: `${card.url} ${card.width}w, ${square.url} ${square.width}w`,
            sizes: '(max-width: 46rem) 100vw, 20rem',
          }
        : {})}
      // Written here rather than read from the media library, where the older
      // covers are described by their file names.
      alt={`Cover of ${nameOf(entry)}`}
      width={shown.width || 600}
      height={shown.height || 600}
      // Never drawn wider than the file is. Some covers only exist small.
      style={cover.width ? { maxWidth: `${cover.width}px` } : undefined}
      loading="lazy"
      decoding="async"
    />
  )
}

/** Sons of God Records · Released November 30, 2026 · Hardcore */
const detailOf = (entry: ListEntry): string =>
  [
    entry.label,
    entry.dateLine || (entry.releaseDate && `Released ${formatReleaseDate(entry.releaseDate)}`),
    entry.genre,
  ]
    .filter(Boolean)
    .join(' · ')

const Entry = ({ entry, heading: Heading }: { entry: ListEntry; heading: 'h2' | 'h3' }) => {
  const listen = listenFor(entry)
  const detail = detailOf(entry)

  return (
    <li className="ph-entry" id={entry.anchor}>
      <header className="ph-entry__head">
        <Heading className="ph-entry__title">
          {entry.artist && (
            <span className="ph-entry__artist">
              {entry.artistSlug ? (
                <Link href={`/artists/${entry.artistSlug}`}>{entry.artist}</Link>
              ) : (
                entry.artist
              )}
            </span>
          )}{' '}
          <em className="ph-album ph-entry__album">{entry.album}</em>
        </Heading>
        {entry.rank !== null && (
          <p className="ph-entry__rank">
            <span className="ph-visually-hidden">Number </span>
            {entry.rank}
          </p>
        )}
      </header>

      <Cover entry={entry} />

      <div className="ph-entry__body">
        {detail && <p className="ph-entry__detail">{detail}</p>}
        <div className="ph-entry__blurb">
          <RichText data={entry.blurb} />
        </div>
        <Links entry={entry} listen={listen} />
        {listen && (
          <ListPlayer
            id={entry.anchor}
            src={listen.src}
            title={nameOf(entry)}
            service={listen.service}
          />
        )}
      </div>
    </li>
  )
}

/**
 * The rundown after the last entry. It comes last so that a countdown is not
 * given away, and it reads from number one down whichever way the list itself
 * ran, because by now the reader is looking something up.
 */
const Recap = ({ sections }: { sections: ListSection[] }) => (
  <nav className="ph-recap" aria-labelledby="full-list">
    <h2 className="ph-h2" id="full-list">
      The full list
    </h2>
    <div className="ph-recap__sections">
      {sections.map((section, index) => {
        const entries = section.ranked
          ? [...section.entries].sort((a, b) => Number(a.rank) - Number(b.rank))
          : section.entries

        return (
          <div key={index}>
            {section.heading && <h3 className="ph-eyebrow">{section.heading}</h3>}
            <ol>
              {entries.map((entry) => (
                <li key={entry.anchor}>
                  <a href={`#${entry.anchor}`}>
                    {entry.rank !== null && <span className="ph-recap__rank">{entry.rank}</span>}
                    <span>
                      <em className="ph-album">{entry.album}</em>
                      {entry.artist && <span className="ph-recap__artist">{entry.artist}</span>}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        )
      })}
    </div>
  </nav>
)

/** Under the introduction. A list with one section, or none with a name, has nowhere to jump. */
export const JumpLinks = ({ sections }: { sections: ListSection[] }) => {
  const targets = sections.filter((section) => section.anchor)
  if (targets.length < 2) return null

  return (
    <nav className="ph-jump" aria-label="Jump to a section">
      <ul className="ph-tags">
        {targets.map((section) => (
          <li key={section.anchor}>
            <a className="ph-tag" href={`#${section.anchor}`}>
              {section.heading}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export const AlbumList = ({
  sections,
  countdown,
  recap,
}: {
  sections: ListSection[]
  countdown: boolean
  recap: boolean
}) => (
  <div className="ph-container ph-list">
    {/* The players are the one part that needs a script, so without one the
        buttons go and the links beside them are the way to listen. */}
    <noscript>
      <style>{'.ph-listen{display:none}'}</style>
    </noscript>

    <OnePlayerAtATime>
      {sections.map((section, index) => {
        // Safari drops list semantics along with the markers, hence the role.
        const entries = section.entries.map((entry) => (
          <Entry key={entry.anchor} entry={entry} heading={section.heading ? 'h3' : 'h2'} />
        ))

        return (
          <section
            key={index}
            className="ph-list__section"
            id={section.anchor || undefined}
            aria-labelledby={section.anchor ? `${section.anchor}-heading` : undefined}
          >
            {(section.heading || section.intro) && (
              <header className="ph-list__head">
                <hr className="ph-rule" />
                {section.heading && (
                  <h2 className="ph-display" id={`${section.anchor}-heading`}>
                    {section.heading}
                  </h2>
                )}
                {section.intro && <p className="ph-lede">{section.intro}</p>}
              </header>
            )}
            {section.ranked ? (
              <ol className="ph-list__entries" role="list" reversed={countdown}>
                {entries}
              </ol>
            ) : (
              <ul className="ph-list__entries" role="list">
                {entries}
              </ul>
            )}
          </section>
        )
      })}
    </OnePlayerAtATime>

    {recap && <Recap sections={sections} />}
  </div>
)
