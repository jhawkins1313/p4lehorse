import { cache } from 'react'
import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { getPostBySlug, getPosts } from '../../../../lib/queries'
import { previewEditor } from '../../../../lib/preview'
import { RichText } from '../../../../components/RichText'
import { Pick } from '../../../../components/Pick'
import { AlbumList, JumpLinks } from '../../../../components/AlbumList'
import { PostGrid } from '../../../../components/PostCard'
import { Subscribe } from '../../../../components/Subscribe'
import {
  FORMAT_LABELS,
  formatDate,
  isoDate,
  absoluteUrl,
  OG_IMAGE,
  SITE_NAME,
  metaDescription,
} from '../../../../lib/site'
import {
  albumListNodes,
  articleNode,
  graph,
  postBreadcrumbNode,
} from '../../../../lib/schema'
import { resolveList } from '../../../../lib/albumList'

export const revalidate = 60
export const dynamicParams = true

/** Metadata and page both need the article, and one request should ask for it once. */
const loadPost = cache(async (slug: string) => {
  const editor = await previewEditor()
  return { post: await getPostBySlug(slug, editor), preview: Boolean(editor) }
})

export async function generateStaticParams() {
  // The Docker build renders against a throwaway database with no content in
  // it. Returning nothing there is correct: every article is still reachable,
  // Next just renders it on first request and caches it from then on.
  try {
    const result = await getPosts({ limit: 100 })
    return result.docs.map((post: any) => ({ slug: post.slug }))
  } catch {
    return []
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const { post, preview } = await loadPost(slug)
  if (!post) return { title: 'That page is gone.' }

  const artist = typeof post.artist === 'object' ? post.artist : null
  // Album art beats the masthead as a per-article card: it is the thing a
  // reader recognises in a feed.
  const cover = post.coverArt?.sizes?.square?.url || post.coverArt?.url
  // A share image made for the job goes out as uploaded, at its own shape.
  const share = post.seo?.image?.url ? post.seo.image : null
  const image = share?.url || cover

  // The layout's template adds the site name, so one pasted in with the title
  // would print twice.
  const title =
    post.seo?.title?.replace(/\s*\|\s*P4LEHORSE\s*$/i, '') ||
    (post.format === 'review' && post.albumTitle && artist?.name
      ? `${post.albumTitle} — ${artist.name}`
      : post.title)
  const description = post.seo?.description || post.excerpt

  return {
    title,
    description: metaDescription(description),
    ...(preview ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: 'article',
      // Declaring openGraph here replaces the layout's rather than merging with
      // it, so siteName has to be restated or the card loses it. The url has to
      // be explicit too: Next emits no og:url from the canonical alone.
      siteName: SITE_NAME,
      url: absoluteUrl(`/posts/${post.slug}`),
      title,
      description,
      publishedTime: post.publishedAt || undefined,
      images: image
        ? [
            {
              url: absoluteUrl(image),
              width: share?.width || 1200,
              height: share?.height || 1200,
            },
          ]
        : [{ url: absoluteUrl(OG_IMAGE), width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteUrl(image || OG_IMAGE)],
    },
    alternates: { canonical: absoluteUrl(`/posts/${post.slug}`) },
  }
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { post, preview } = await loadPost(slug)
  if (!post) notFound()

  const artist = typeof post.artist === 'object' ? post.artist : null
  const author = typeof post.author === 'object' ? post.author : null
  const genres = Array.isArray(post.genres)
    ? post.genres.filter((g: any) => typeof g === 'object')
    : []

  // Related runs on format now that the sections are gone. A young site can hold
  // only one piece in a format, so fall back to the latest rather than render an
  // empty block.
  const sameFormat = await getPosts({ format: post.format, limit: 3, exclude: post.id })
  const related = sameFormat.docs.length
    ? sameFormat
    : await getPosts({ limit: 3, exclude: post.id })
  const relatedLabel = sameFormat.docs.length
    ? `More ${FORMAT_LABELS[post.format].toLowerCase()}s`
    : 'Latest'

  // Empty for everything that is not a roundup with albums in it.
  const sections = resolveList(post)
  const lists = albumListNodes(post, sections)

  const jsonLd = graph(
    {
      ...articleNode({
        post,
        artist,
        author,
        image: post.coverArt?.sizes?.square?.url || post.coverArt?.url,
      }),
      ...(lists.length ? { mainEntity: lists.map((list) => ({ '@id': list['@id'] })) } : {}),
    },
    postBreadcrumbNode(post),
    ...lists,
  )

  // Closes the article, so on a roundup it has to wait until after the list.
  const authorNote = author?.name ? (
    <div className="ph-author">
      {author.avatar?.url && <img src={author.avatar.url} alt="" width={56} height={56} />}
      <p>
        <strong>{author.name}</strong>
        {author.bio}
      </p>
    </div>
  ) : null

  return (
    <>
      {preview && (
        <p className="ph-preview-bar" role="status">
          {post._status === 'published' ? 'Preview' : 'Draft preview'}. Only signed-in editors see
          this. {/* A plain link: next/link would fetch it early and end the preview. */}
          <a href="/preview/exit">Leave preview</a>
        </p>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article>
        <section className="ph-section ph-article-head">
          <div className="ph-container ph-container--prose">
            <p className="ph-eyebrow">{FORMAT_LABELS[post.format]}</p>
            <h1 className="ph-h1" style={{ marginTop: 'var(--ph-space-3)' }}>
              {post.title}
            </h1>

            <div className="ph-byline">
              {author?.name && <strong>{author.name}</strong>}
              {/* A draft has no date until it is published. */}
              {author?.name && post.publishedAt && <span>&middot;</span>}
              {post.publishedAt && (
                <time dateTime={isoDate(post.publishedAt)}>{formatDate(post.publishedAt)}</time>
              )}
              {genres.length > 0 && <span>&middot;</span>}
              {genres.length > 0 && <span>{genres.map((g: any) => g.name).join(', ')}</span>}
            </div>

            {genres.length > 0 && (
              <ul className="ph-tags" style={{ marginBottom: 'var(--ph-space-6)' }}>
                {genres.map((genre: any) => (
                  <li key={genre.id}>
                    <Link className="ph-tag" href={`/genre/${genre.slug}`}>
                      {genre.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {post.format === 'roundup' && post.coverArt && (
              <img
                className="ph-lead-image"
                src={post.coverArt.sizes?.wide?.url || post.coverArt.url}
                alt={post.coverArt.alt || ''}
                width={post.coverArt.width || undefined}
                height={post.coverArt.height || undefined}
              />
            )}

            {post.format !== 'roundup' && (post.coverArt || post.albumTitle) && (
              <div className="ph-record">
                {post.coverArt && (
                  <img
                    className="ph-cover"
                    src={post.coverArt.sizes?.square?.url || post.coverArt.url}
                    alt={post.coverArt.alt || ''}
                    width={1200}
                    height={1200}
                  />
                )}
                <dl>
                  {artist?.name && (
                    <>
                      <dt>Artist</dt>
                      <dd>
                        <Link href={`/artists/${artist.slug}`}>{artist.name}</Link>
                      </dd>
                    </>
                  )}
                  {post.albumTitle && (
                    <>
                      <dt>Album</dt>
                      <dd>
                        <em className="ph-album">{post.albumTitle}</em>
                      </dd>
                    </>
                  )}
                  {post.releaseDate && (
                    <>
                      <dt>Released</dt>
                      <dd>{formatDate(post.releaseDate)}</dd>
                    </>
                  )}
                  {post.label && (
                    <>
                      <dt>Label</dt>
                      <dd>{post.label}</dd>
                    </>
                  )}
                  {artist?.country && (
                    <>
                      <dt>From</dt>
                      <dd>{artist.country}</dd>
                    </>
                  )}
                </dl>
              </div>
            )}

            <p className="ph-lede">{post.excerpt}</p>

            <RichText data={post.content} />

            <JumpLinks sections={sections} />

            {sections.length === 0 && authorNote}
          </div>

          {sections.length > 0 && (
            <>
              <AlbumList
                sections={sections}
                countdown={(post.list?.order || 'countdown') === 'countdown'}
                recap={post.list?.recap !== false}
              />
              <div className="ph-container ph-container--prose ph-list__outro">
                <RichText data={post.list?.outro} />
                {authorNote}
              </div>
            </>
          )}

          {/* The Pick closes the review it belongs to, so it stays inside the
              article section. In its own ph-section the two sets of block
              padding stacked up and left it 160px clear of the byline. */}
          {(post.bandcamp?.platform === 'youtube'
            ? post.bandcamp?.youtubeUrl
            : post.bandcamp?.albumId) && (
            <div className="ph-container ph-article-pick">
              <Pick
                platform={post.bandcamp.platform}
                albumId={post.bandcamp.albumId}
                trackId={post.bandcamp.trackId}
                url={post.bandcamp.url}
                youtubeUrl={post.bandcamp.youtubeUrl}
                quote={post.bandcamp.quote}
                label={
                  artist?.name && post.albumTitle
                    ? `${artist.name} · ${post.albumTitle}`
                    : post.title
                }
              />
            </div>
          )}
        </section>
      </article>

      {related.docs.length > 0 && (
        <section className="ph-section">
          <div className="ph-container">
            <p className="ph-eyebrow">{relatedLabel}</p>
            <h2 className="ph-h2" style={{ marginTop: 0 }}>
              Keep going
            </h2>
            <PostGrid posts={related.docs} />
          </div>
        </section>
      )}

      <Subscribe source={`post:${post.slug}`} />
    </>
  )
}
