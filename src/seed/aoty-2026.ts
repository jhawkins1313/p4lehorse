/**
 * Loads the 2026 Albums of the Year list into a Roundup, always as a draft.
 *
 *   npm run seed:aoty -- --dir <folder>                                local
 *   npm run seed:aoty -- --dir <folder> --url https://p4lehorse.com    live site
 *
 * The folder is the one holding aoty-2026.json, its header and share images, and
 * covers/. That JSON is the source of truth for the copy, so nothing from it is
 * repeated here.
 *
 * Options
 *   --dir <folder>   where aoty-2026.json is
 *   --url <origin>   site to write to (default http://localhost:3000)
 *   --replace        rebuild the list on a post that already exists. This
 *                    overwrites edits made in the admin.
 *   --dry-run        sign in, check everything, write nothing
 *
 * It works over the REST API and signs in as an editor: set PAYLOAD_EMAIL and
 * PAYLOAD_PASSWORD, or it asks.
 *
 * An album the site has reviewed is linked to its review by id, and only what
 * the review does not already say is stored on the entry, so the review stays
 * the source for the rest (see "Album lists in a Roundup" in CLAUDE.md).
 *
 * Everything is read and checked before the first write. Payload skips
 * validation when it saves a draft, so a mistake let through here would only
 * surface when somebody pressed Publish.
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'
import { noEmDash } from '../fields/slug'
import { resolveEntry, listenUrl } from '../lib/albumList'
import { validateYouTubeUrl } from '../lib/youtube'
import { doc, p, em } from './lexical'

const args = process.argv.slice(2)
const hasFlag = (name: string) => args.includes(`--${name}`)
const option = (name: string) => {
  const at = args.indexOf(`--${name}`)
  return at >= 0 ? args[at + 1] : undefined
}

const BASE = (option('url') || 'http://localhost:3000').replace(/\/+$/, '')
const DIR = option('dir')
const REPLACE = hasFlag('replace')
const DRY_RUN = hasFlag('dry-run')

/**
 * The one entry whose detail line is not simply its label and its date. The JSON
 * gives the wording in a note, and the article copy shows it like this.
 */
const DETAIL_LINES: Record<string, { label: string; dateLine: string }> = {
  'pieti-wedding-photos': {
    label: 'The Fourth Wind',
    dateLine: 'Self-released April 18, 2025. Reissued March 20, 2026.',
  },
}

/**
 * A Spotify link in the JSON and the article copy that opens another record by
 * the same artist: Forest of Iniquity, from 2020. Matched on the wrong link, so
 * correcting the JSON makes this do nothing.
 */
const WRONG_SPOTIFY_LINKS: Record<string, string> = {
  'https://open.spotify.com/album/4smABnoVsQnAXK9RB2XaMB':
    'https://open.spotify.com/album/4nrtGUVRr48pbPxzQbT4NP',
}

// ----------------------------------------------------------------- REST client

let token = ''

const api = async (route: string, init: RequestInit = {}): Promise<any> => {
  const isForm = init.body instanceof FormData
  const res = await fetch(`${BASE}/api${route}`, {
    ...init,
    headers: {
      ...(init.body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
  })
  const text = await res.text()
  let json: any = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    // not JSON; the raw text goes into the error below
  }
  if (!res.ok) {
    const detail =
      json?.errors
        ?.map((e: any) => [e.message, e.data ? JSON.stringify(e.data) : ''].join(' '))
        .join('; ') || text.slice(0, 400)
    throw new Error(`${init.method || 'GET'} ${route} failed with ${res.status}: ${detail}`)
  }
  return json
}

const findOne = async (collection: string, field: string, value: string, extra = '') =>
  (
    await api(
      `/${collection}?where[${field}][equals]=${encodeURIComponent(value)}&limit=1&depth=0${extra}`,
    )
  ).docs[0] || null

const send = (route: string, method: 'POST' | 'PATCH', data: object) =>
  api(route, { method, body: JSON.stringify(data) })

const askCredentials = async () => {
  let email = process.env.PAYLOAD_EMAIL
  let password = process.env.PAYLOAD_PASSWORD
  if (email && password) return { email, password }

  const rl = createInterface({ input: process.stdin, output: process.stdout })
  if (!email) email = (await rl.question('  Editor email: ')).trim()
  if (!password) {
    // Echo nothing while the password is typed.
    const out = rl as any
    const write = out._writeToOutput
    out._writeToOutput = (s: string) => {
      if (s.includes('Password')) write.call(out, s)
    }
    password = await rl.question('  Password: ')
    out._writeToOutput = write
    console.log('')
  }
  rl.close()
  return { email, password }
}

// ------------------------------------------------------------------- Shaping

/** "*Album* and “Track”" becomes a paragraph with an italic run. */
const paragraph = (text: string) =>
  p(
    ...text
      .split(/(\*[^*]+\*)/)
      .filter(Boolean)
      .map((run) => (/^\*.+\*$/.test(run) ? em(run.slice(1, -1)) : run)),
  )

/** Noon, the way the admin's own day picker stores a date. */
const day = (date: string) => `${date}T12:00:00.000Z`

const slugOf = (url: string) => url.split('/').pop() as string

/**
 * A track to open on and an album to play through, in the one link the YouTube
 * parser takes.
 */
const youtubeLink = (listen: any): string => {
  const video = listen.youtubeUrl && new URL(listen.youtubeUrl).searchParams.get('v')
  const list = new URL(listen.url).searchParams.get('list')
  return video ? `https://music.youtube.com/watch?v=${video}&list=${list}` : listen.url
}

/** What the JSON says about an album, in the shape of a list entry. */
const wantedFields = (entry: any) => ({
  albumTitle: entry.title,
  artistName: entry.artist,
  label: entry.label,
  releaseDate: day(entry.releaseDate),
  ...DETAIL_LINES[entry.id],
})

const playerFields = (listen: any) =>
  listen.platform === 'youtube'
    ? { platform: 'youtube', youtubeUrl: youtubeLink(listen) }
    : {
        platform: 'bandcamp',
        albumId: listen.albumId,
        trackId: listen.trackId,
        url: listen.url,
      }

/** The JSON's fields, less whatever the review already gives the same answer to. */
const overrides = (entry: any, review: any) => {
  const wanted: Record<string, any> = wantedFields(entry)
  const player: Record<string, any> = playerFields(entry.listen)
  const fromReview = resolveEntry({}, review)

  if (fromReview.album === wanted.albumTitle) delete wanted.albumTitle
  // LIGHT's review has no artist until this script links one, and US Golf 95's
  // is spelled wrong until it is fixed. Both are settled before the list is
  // saved, so a reviewed album never needs its artist typed in.
  delete wanted.artistName
  if (fromReview.label === wanted.label) delete wanted.label
  if (fromReview.releaseDate?.slice(0, 10) === entry.releaseDate) delete wanted.releaseDate

  const has = fromReview.player
  const samePlayer =
    has?.platform === player.platform &&
    (player.platform === 'youtube'
      ? has?.youtubeUrl === player.youtubeUrl
      : has?.albumId === player.albumId &&
        has?.trackId === player.trackId &&
        listenUrl(has) === player.url)

  return { ...wanted, ...(samePlayer ? {} : player) }
}

const withoutNulls = (fields: Record<string, any>) =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null && value !== undefined))

// -------------------------------------------------------------------- Checks

const checkData = (data: any): string[] => {
  const problems: string[] = []

  for (const section of data.page.sections) {
    const entries = data.entries.filter((entry: any) => entry.section === section.id)
    const ranks = entries.map((entry: any) => entry.rank).join()
    // The page counts positions, so the file has to be in countdown order.
    const expected = section.order
      ? entries.map((_: any, index: number) => entries.length - index).join()
      : entries.map(() => null).join()
    if (!entries.length) problems.push(`${section.heading} has no albums`)
    if (ranks !== expected) problems.push(`${section.heading} runs ${ranks}, not ${expected}`)
  }

  const copy: [string, string][] = [
    ['title', data.page.title],
    ['excerpt', data.page.excerpt],
    ['search title', data.page.seoTitle],
    ['search description', data.page.seoDescription],
    ...[...data.page.intro, ...data.page.outro].map((t: string): [string, string] => ['page copy', t]),
    ...data.entries.flatMap((entry: any) =>
      [entry.title, entry.artist, entry.label, entry.blurb]
        .filter(Boolean)
        .map((text: string): [string, string] => [entry.id, text]),
    ),
  ]
  for (const [where, text] of copy) {
    if (noEmDash(text) !== true) problems.push(`${where} has an em or en dash in it`)
  }

  for (const entry of data.entries) {
    if (entry.listen.platform === 'youtube' && validateYouTubeUrl(youtubeLink(entry.listen)) !== true)
      problems.push(`${entry.id} has a YouTube link the player cannot read`)
    if (entry.cover.localFile && !fs.existsSync(path.join(DIR as string, entry.cover.localFile)))
      problems.push(`${entry.id} is missing ${entry.cover.localFile}`)
  }
  for (const image of [data.page.headerImage, data.page.ogImage]) {
    if (!fs.existsSync(path.join(DIR as string, image.file))) problems.push(`missing ${image.file}`)
  }

  return problems
}

// --------------------------------------------------------------------- Media

/** Reuses an upload from an earlier run, found by its file name. */
const ensureMedia = async (file: string, alt: string): Promise<number> => {
  const filename = path.basename(file)
  const existing = await findOne('media', 'filename', filename)
  if (existing) return existing.id

  const form = new FormData()
  const bytes = fs.readFileSync(path.join(DIR as string, file))
  form.append('file', new Blob([new Uint8Array(bytes)], { type: 'image/jpeg' }), filename)
  form.append('_payload', JSON.stringify({ alt }))
  const { doc: created } = await api('/media', { method: 'POST', body: form })
  console.log(`  uploaded ${filename}`)
  return created.id
}

// ------------------------------------------------- Records the list depends on

const MISSPELLED = { id: 10, wrong: 'US Golft 95', right: 'US Golf 95' }
const LIGHT_REVIEW = 28
const WOULD = DRY_RUN ? 'would ' : ''

const fixRecords = async (reviews: Map<number, any>) => {
  const golf = await api(`/artists/${MISSPELLED.id}?depth=0`)
  if (golf.name === MISSPELLED.wrong) {
    if (!DRY_RUN) await send(`/artists/${MISSPELLED.id}`, 'PATCH', { name: MISSPELLED.right })
    console.log(`  ${WOULD}rename artist ${MISSPELLED.id}: "${MISSPELLED.wrong}" to "${MISSPELLED.right}"`)
  } else if (golf.name !== MISSPELLED.right) {
    throw new Error(`Artist ${MISSPELLED.id} is "${golf.name}", which is not the record expected.`)
  }

  const review = reviews.get(LIGHT_REVIEW)
  if (!review.artist) {
    // Saving over a review that somebody is part way through editing would
    // publish their unfinished changes along with the artist.
    const newest = await api(`/posts/${LIGHT_REVIEW}?draft=true&depth=0`)
    if (newest._status !== 'published') {
      throw new Error(
        `Review ${LIGHT_REVIEW} (${review.title}) has unpublished edits. Publish or discard them, then run this again.`,
      )
    }
    if (!DRY_RUN) {
      const light =
        (await findOne('artists', 'slug', 'light')) ||
        (await send('/artists', 'POST', { name: 'LIGHT' })).doc
      await send(`/posts/${LIGHT_REVIEW}`, 'PATCH', { artist: light.id, _status: 'published' })
    }
    console.log(`  ${WOULD}create the LIGHT artist and link it to review ${LIGHT_REVIEW}`)
  }
}

// ----------------------------------------------------------------------- Run

const run = async () => {
  if (!DIR) throw new Error('Say where the list is: --dir "<folder holding aoty-2026.json>"')
  const data = JSON.parse(fs.readFileSync(path.join(DIR, 'aoty-2026.json'), 'utf8'))
  const { page } = data

  const problems = checkData(data)
  if (problems.length) throw new Error(`The list is not ready:\n    ${problems.join('\n    ')}`)

  console.log(`\n${page.title} -> ${BASE}${DRY_RUN ? '  (dry run, nothing is saved)' : ''}\n`)
  token = (
    await api('/users/login', { method: 'POST', body: JSON.stringify(await askCredentials()) })
  ).token

  // --- read and check everything the list points at
  const author = await api(`/users/${page.author.id}?depth=0`)
  if (author.name !== page.author.name)
    throw new Error(`User ${page.author.id} is "${author.name}", not "${page.author.name}".`)

  for (const id of page.genreIds) await api(`/genres/${id}?depth=0`)

  const existing = await findOne('posts', 'slug', page.slug, '&draft=true')
  if (existing && !REPLACE)
    throw new Error(
      `/posts/${page.slug} already exists. Run again with --replace to rebuild it from the file, which overwrites edits made in the admin.`,
    )

  const reviews = new Map<number, any>()
  const interviews = new Map<string, any>()
  for (const entry of data.entries) {
    if (entry.cms.postId) {
      const review = await api(`/posts/${entry.cms.postId}?depth=1`)
      if (review.slug !== slugOf(entry.reviewUrl) || review._status !== 'published')
        throw new Error(`Post ${entry.cms.postId} is not the published review of ${entry.title}.`)
      if (review.artist && review.artist.name !== entry.artist && review.artist.id !== MISSPELLED.id)
        throw new Error(`Post ${review.id} is by "${review.artist.name}", not "${entry.artist}".`)
      reviews.set(entry.cms.postId, review)
    }
    if (entry.interviewUrl) {
      const interview = await findOne('posts', 'slug', slugOf(entry.interviewUrl))
      if (interview?.format !== 'interview')
        throw new Error(`No published interview at ${entry.interviewUrl}.`)
      interviews.set(entry.id, interview)
    }
  }

  // --- write
  await fixRecords(reviews)
  if (DRY_RUN) {
    console.log(`\n  Everything checks out: ${data.entries.length} albums, ${reviews.size} reviews, ${interviews.size} interviews.\n`)
    return
  }

  const sections = []
  for (const section of page.sections) {
    const entries = []
    for (const entry of data.entries.filter((e: any) => e.section === section.id)) {
      const review = reviews.get(entry.cms.postId)
      const own = review
        ? overrides(entry, review)
        : {
            ...wantedFields(entry),
            ...playerFields(entry.listen),
            cover: await ensureMedia(entry.cover.localFile, entry.cover.alt),
            ...(entry.genre.id ? { genre: entry.genre.id } : { genreText: entry.genre.name }),
          }

      entries.push(
        withoutNulls({
          review: review?.id,
          interview: interviews.get(entry.id)?.id,
          blurb: doc([paragraph(entry.blurb)]),
          ...own,
          spotifyUrl: WRONG_SPOTIFY_LINKS[entry.moreLinks.spotify] ?? entry.moreLinks.spotify,
          anchor: entry.id,
        }),
      )
      console.log(
        `  ${section.heading} ${entry.rank ?? '-'}: ${entry.artist}, ${entry.title}` +
          (review ? `  (review ${review.id}${Object.keys(own).length ? `, plus ${Object.keys(own).join(', ')}` : ''})` : ''),
      )
    }
    sections.push({ heading: section.heading, unranked: !section.order, entries })
  }

  const post = {
    title: page.title,
    slug: page.slug,
    slugLock: true,
    format: 'roundup',
    excerpt: page.excerpt,
    author: page.author.id,
    genres: page.genreIds,
    coverArt: await ensureMedia(page.headerImage.file, page.headerImage.alt),
    content: doc(page.intro.map(paragraph)),
    list: {
      order: 'countdown',
      recap: false,
      sections,
      outro: doc(page.outro.map(paragraph)),
    },
    seo: {
      title: page.seoTitle.replace(/\s*\|\s*P4LEHORSE\s*$/, ''),
      description: page.seoDescription,
      image: await ensureMedia(page.ogImage.file, page.headerImage.alt),
    },
    // No publishedAt: the site stamps the real moment when it is published.
    _status: 'draft',
  }

  const saved = existing
    ? await send(`/posts/${existing.id}?draft=true`, 'PATCH', post)
    : await send('/posts?draft=true', 'POST', post)

  console.log(`\n  ${existing ? 'Rebuilt' : 'Created'} "${page.title}" as a draft.`)
  console.log(`  Edit:     ${BASE}/admin/collections/posts/${saved.doc.id}`)
  console.log(`  Preview:  ${BASE}/preview?slug=${page.slug}   (sign in to the admin first)\n`)
}

run().then(
  () => process.exit(0),
  (err) => {
    console.error(`\n  ${err.message}\n`)
    process.exit(1)
  },
)
