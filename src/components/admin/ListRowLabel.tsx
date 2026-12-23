'use client'

import { useConfig, useFormFields, useRowLabel } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { rankFor, resolveEntry } from '../../lib/albumList'

/**
 * Labels for the collapsed rows in The List tab. Payload's own are "Album 01" to
 * "Album 10", which is no help when the job is dragging ten records into order.
 */

/** "Extreme, 10 albums" */
export const SectionLabel = () => {
  const { data, path, rowNumber } = useRowLabel<{ heading?: string }>()
  const count = useFormFields(([fields]) => fields[`${path}.entries`]?.rows?.length || 0)

  return (
    <span>
      {data?.heading || `Section ${(rowNumber ?? 0) + 1}`}, {count}{' '}
      {count === 1 ? 'album' : 'albums'}
    </span>
  )
}

/** "No. 3: The Tale of Vlad Țepeș, Days ov Yore", and whatever is still missing. */
export const EntryLabel = () => {
  const { data, path, rowNumber } = useRowLabel<any>()
  const {
    config: {
      routes: { api },
    },
  } = useConfig()

  const order = useFormFields(([fields]) => fields['list.order']?.value as string | undefined)
  const total = useFormFields(
    ([fields]) => fields[path.slice(0, path.lastIndexOf('.'))]?.rows?.length || 0,
  )

  // "list.sections.2.entries.0" belongs to the section at "list.sections.2".
  const unranked = useFormFields(([fields]) =>
    Boolean(fields[`${path.slice(0, path.lastIndexOf('.entries.'))}.unranked`]?.value),
  )

  // The form only holds the review's id, so the names behind it have to be
  // fetched before the row can say what album it is.
  const reviewId = data?.review
  const [review, setReview] = useState<any>(null)

  useEffect(() => {
    if (!reviewId) {
      setReview(null)
      return
    }
    const controller = new AbortController()
    const select = ['albumTitle', 'artist', 'coverArt', 'bandcamp']
      .map((field) => `select[${field}]=true`)
      .join('&')

    fetch(`${api}/posts/${reviewId}?depth=1&${select}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then(setReview)
      .catch(() => {})

    return () => controller.abort()
  }, [api, reviewId])

  const { album, artist, cover, player } = resolveEntry(data, review)
  const rank = unranked ? null : rankFor(rowNumber ?? 0, total, order)
  const name = [album, artist].filter(Boolean).join(', ') || 'New album'

  // A missing player does not block publishing, because some records are on
  // neither service. It should not go unnoticed either.
  const loading = Boolean(reviewId) && !review
  const missing = loading || !album ? [] : [!cover && 'no cover', !player && 'no player'].filter(Boolean)

  return (
    <span>
      {rank !== null && `No. ${rank}: `}
      {loading ? 'Loading review' : name}
      {missing.length > 0 && (
        <span style={{ color: 'var(--theme-warning-500)' }}> ({missing.join(', ')})</span>
      )}
    </span>
  )
}
