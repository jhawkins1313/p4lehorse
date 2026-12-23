import { slugify } from '../fields/slug'
import { parseYouTubeRef, youtubeMusicUrl } from './youtube'

/**
 * The album list inside a Roundup, resolved from what the CMS stores to what the
 * page shows.
 *
 * An entry can point at a review already on the site, and then everything but
 * the blurb comes from the review. Nothing is copied across when the editor
 * picks one: the lookup happens here, on render, so a cover swapped or an album
 * id corrected on the review is corrected in the list too. Anything typed into
 * the entry itself wins.
 *
 * This file takes no dependency on payload-config, because the admin's row
 * labels resolve entries with it as well and they run in the browser.
 */

export type ListOrder = 'countdown' | 'ascending' | 'unranked'

export type ListPlayerData = {
  platform: 'bandcamp' | 'youtube'
  albumId?: string | null
  trackId?: string | null
  url?: string | null
  youtubeUrl?: string | null
}

export type ListEntry = {
  anchor: string
  rank: number | null
  album: string
  artist: string
  artistSlug: string | null
  cover: any
  label: string | null
  releaseDate: string | null
  dateLine: string | null
  genre: string | null
  blurb: any
  reviewSlug: string | null
  interviewSlug: string | null
  spotifyUrl: string | null
  player: ListPlayerData | null
}

export type ListSection = {
  /** For a jump link. Null when there is no heading to make one from. */
  anchor: string | null
  ranked: boolean
  heading: string | null
  intro: string | null
  entries: ListEntry[]
}

/** Nothing to play counts as no player, a YouTube link that will not parse included. */
const playable = (source: any): ListPlayerData | null => {
  if (source?.platform === 'youtube') {
    return parseYouTubeRef(source.youtubeUrl)
      ? { platform: 'youtube', youtubeUrl: source.youtubeUrl }
      : null
  }
  return source?.albumId
    ? {
        platform: 'bandcamp',
        albumId: source.albumId,
        trackId: source.trackId,
        url: source.url,
      }
    : null
}

/**
 * The way out to the record. A YouTube player can open on a track the editor
 * picked, but the link promises the album, so it goes there whenever it can.
 */
export const listenUrl = (player: ListPlayerData | null): string | null => {
  if (player?.platform !== 'youtube') return player?.url || null
  const ref = parseYouTubeRef(player.youtubeUrl)
  return ref && youtubeMusicUrl(ref.listId ? { videoId: null, listId: ref.listId } : ref)
}

/**
 * The player is taken whole from one side or the other. Falling back field by
 * field, the way the titles do, could put one record's album id over another
 * record's link. The exception is a track id typed on its own, which can only
 * mean "the review's player, opened on this song".
 */
const resolvePlayer = (entry: any, review: any): ListPlayerData | null => {
  const own = playable(entry)
  if (own) return own

  const inherited = playable(review?.bandcamp)
  return inherited?.platform === 'bandcamp' && entry?.trackId
    ? { ...inherited, trackId: entry.trackId }
    : inherited
}

export const resolveEntry = (entry: any, review: any) => ({
  album: (entry?.albumTitle || review?.albumTitle || '') as string,
  artist: (entry?.artistName || review?.artist?.name || '') as string,
  // A name typed over the review's is often a split or a collaboration, which is
  // not the page the review's artist link would go to.
  artistSlug: (entry?.artistName ? null : review?.artist?.slug || null) as string | null,
  cover: entry?.cover || review?.coverArt || null,
  label: (entry?.label || review?.label || null) as string | null,
  releaseDate: (entry?.releaseDate || review?.releaseDate || null) as string | null,
  dateLine: (entry?.dateLine || null) as string | null,
  genre: (entry?.genreText || entry?.genre?.name || review?.genres?.[0]?.name || null) as
    | string
    | null,
  player: resolvePlayer(entry, review),
})

/** A relationship the visitor may not read comes back as a bare id. That is no link. */
const populated = (value: any): any => (value && typeof value === 'object' ? value : null)

/** Rank from position. The editor drags albums about and never types a number. */
export const rankFor = (
  index: number,
  total: number,
  order?: string | null,
): number | null => {
  if (order === 'unranked') return null
  return order === 'ascending' ? index + 1 : total - index
}

/**
 * Sections as the page renders them. Ranks are counted before anything is
 * dropped: an entry that loses its details because its review was unpublished
 * disappears, and the albums around it keep the positions they were given.
 */
export const resolveList = (post: any): ListSection[] => {
  if (post?.format !== 'roundup') return []

  const order = post.list?.order
  const taken = new Set<string>()

  // Readable, so a link to one album can be shared. A title with no Latin
  // characters in it slugs to nothing, hence the fallback.
  const anchorFor = (wanted: string, fallback: string): string => {
    const base = wanted || fallback
    const anchor = taken.has(base) ? `${base}-${fallback}` : base
    taken.add(anchor)
    return anchor
  }

  return (post.list?.sections || [])
    .map((section: any, sectionIndex: number) => {
      const rows: any[] = section?.entries || []
      const ranked = order !== 'unranked' && !section?.unranked

      return {
        anchor: section?.heading
          ? anchorFor(slugify(section.heading), `section-${sectionIndex + 1}`)
          : null,
        ranked,
        heading: section?.heading || null,
        intro: section?.intro || null,
        entries: rows
          .map((row, index) => {
            const review = populated(row?.review)
            const resolved = resolveEntry(row, review)
            return {
              ...resolved,
              cover: populated(resolved.cover),
              anchor: anchorFor(
                row?.anchor || slugify(`${resolved.artist} ${resolved.album}`),
                `album-${sectionIndex + 1}-${index + 1}`,
              ),
              rank: ranked ? rankFor(index, rows.length, order) : null,
              blurb: row?.blurb,
              reviewSlug: review?.slug || null,
              interviewSlug: populated(row?.interview)?.slug || null,
              spotifyUrl: row?.spotifyUrl || null,
            }
          })
          .filter((entry) => entry.album),
      }
    })
    .filter((section: ListSection) => section.entries.length > 0)
}
