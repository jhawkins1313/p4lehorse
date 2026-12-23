import type { Field, Tab } from 'payload'
import { richText, upload } from 'payload/shared'
import {
  BoldFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  ParagraphFeature,
} from '@payloadcms/richtext-lexical'
import { noEmDash } from './slug'
import { validateYouTubeUrl } from '../lib/youtube'

/** Every run of text in a lexical document, so a copy rule can be run over it. */
const textOf = (node: any): string =>
  [node?.text || '', ...(node?.children || []).map(textOf)].join('')

/** The one editor every piece of copy in a list uses: paragraphs, bold, italics and links. */
const copyEditor = () =>
  lexicalEditor({
    features: [
      ParagraphFeature(),
      BoldFeature(),
      ItalicFeature(),
      LinkFeature({ enabledCollections: [] }),
      InlineToolbarFeature(),
    ],
  })

const copyValidate = async (value: unknown, args: any) => {
  const valid = await richText(value as object, args)
  return valid === true ? noEmDash(textOf((value as any)?.root)) : valid
}

const OR_PICK_A_REVIEW = 'Needed, unless you pick a review above for it to come from.'

/**
 * One album. Picking a review fills in everything but the blurb, and resolveEntry()
 * in lib/albumList.ts is where that happens. The fields under Album details are
 * for records the site has not reviewed, and for overriding one it has.
 */
const entryFields: Field[] = [
  {
    name: 'review',
    label: 'P4LEHORSE review',
    type: 'relationship',
    relationTo: 'posts',
    hasMany: false,
    // Published only. The public cannot read a draft, so an entry pointed at one
    // would reach the page with no title, no cover and no player.
    filterOptions: {
      and: [
        { format: { in: ['review', 'retrospective'] } },
        { _status: { equals: 'published' } },
      ],
    },
    admin: {
      allowCreate: false,
      description:
        'Already reviewed this one? Pick the review and the cover, album, artist and player all come from it, along with a link to read it. Then skip to the blurb.',
    },
  },
  {
    name: 'interview',
    label: 'P4LEHORSE interview',
    type: 'relationship',
    relationTo: 'posts',
    hasMany: false,
    filterOptions: {
      and: [{ format: { equals: 'interview' } }, { _status: { equals: 'published' } }],
    },
    admin: {
      allowCreate: false,
      description: 'Optional. Adds a "Read the interview" link and changes nothing else.',
    },
  },
  {
    name: 'blurb',
    type: 'richText',
    required: true,
    editor: copyEditor(),
    validate: copyValidate,
    admin: {
      description:
        'Two to four sentences. Select text for italics and links. Album titles in italic, track titles in quotation marks, no em dashes.',
    },
  },
  {
    type: 'collapsible',
    // The instruction is in the label because a collapsible prints its description
    // underneath its fields, after the point where it would have helped.
    label: 'Album details and player (leave blank if you picked a review)',
    admin: { description: 'Anything filled in here is used instead of what the review says.' },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'albumTitle',
            type: 'text',
            validate: (value: unknown, { siblingData }: any) =>
              value || siblingData?.review ? noEmDash(value) : OR_PICK_A_REVIEW,
            admin: { width: '50%', description: 'Title only. It renders in italic automatically.' },
          },
          {
            name: 'artistName',
            type: 'text',
            validate: (value: unknown, { siblingData }: any) =>
              value || siblingData?.review ? noEmDash(value) : OR_PICK_A_REVIEW,
            admin: { width: '50%', description: 'Exactly as the artist writes it.' },
          },
        ],
      },
      {
        name: 'cover',
        type: 'upload',
        relationTo: 'media',
        validate: (value, args) =>
          value || (args.siblingData as any)?.review ? upload(value, args as any) : OR_PICK_A_REVIEW,
        admin: { description: 'Square, 1200px or larger. A smaller one is never stretched.' },
      },
      {
        type: 'row',
        fields: [
          {
            name: 'label',
            type: 'text',
            validate: noEmDash,
            admin: { width: '50%', description: 'Record label, or "Self-released".' },
          },
          {
            name: 'releaseDate',
            type: 'date',
            admin: { width: '50%', date: { pickerAppearance: 'dayOnly' } },
          },
        ],
      },
      {
        name: 'dateLine',
        label: 'Date line, in your own words',
        type: 'text',
        validate: noEmDash,
        admin: {
          description:
            'Only for a record one date cannot describe, e.g. "Self-released April 18, 2025. Reissued March 20, 2026." It replaces "Released" and the date.',
        },
      },
      {
        type: 'row',
        fields: [
          {
            name: 'genre',
            type: 'relationship',
            relationTo: 'genres',
            hasMany: false,
            admin: { width: '50%' },
          },
          {
            name: 'genreText',
            label: 'Genre, if it has no page',
            type: 'text',
            validate: noEmDash,
            admin: { width: '50%', description: 'Shown as written, and wins over the genre beside it.' },
          },
        ],
      },
      {
        name: 'platform',
        label: 'Plays from',
        type: 'select',
        defaultValue: 'bandcamp',
        options: [
          { label: 'Bandcamp', value: 'bandcamp' },
          { label: 'YouTube Music', value: 'youtube' },
        ],
      },
      {
        type: 'row',
        admin: { condition: (_data, siblingData) => siblingData?.platform !== 'youtube' },
        fields: [
          {
            name: 'albumId',
            label: 'Bandcamp album ID',
            type: 'text',
            validate: (value: unknown) =>
              !value || /^\d+$/.test(String(value).trim())
                ? true
                : 'Digits only: the number after "album=" in the embed code, not the whole thing.',
            admin: {
              width: '50%',
              description: 'The number after "album=" in the embed code Bandcamp gives you.',
            },
          },
          {
            name: 'trackId',
            label: 'Bandcamp track ID',
            type: 'text',
            validate: (value: unknown) =>
              !value || /^\d+$/.test(String(value).trim())
                ? true
                : 'Digits only: the number after "track=" in the embed code.',
            admin: {
              width: '50%',
              description: 'Optional. The number after "track=" to open on one song.',
            },
          },
        ],
      },
      {
        name: 'url',
        label: 'Bandcamp album page',
        type: 'text',
        admin: {
          condition: (_data, siblingData) => siblingData?.platform !== 'youtube',
          description:
            'e.g. https://artist.bandcamp.com/album/record-name. Used for the "Full album on Bandcamp" link.',
        },
      },
      {
        name: 'youtubeUrl',
        label: 'YouTube Music link',
        type: 'text',
        validate: validateYouTubeUrl,
        admin: {
          condition: (_data, siblingData) => siblingData?.platform === 'youtube',
          description:
            'Paste the share link. One carrying an album (list=OLAK5uy_...) plays the record through, a plain track link plays the one song. One carrying both opens on the track and links out to the album.',
        },
      },
      {
        name: 'spotifyUrl',
        label: 'Spotify link',
        type: 'text',
        validate: (value: unknown) =>
          !value || /^https:\/\/open\.spotify\.com\//.test(String(value).trim())
            ? true
            : 'Paste the full link, starting https://open.spotify.com/',
        admin: { description: 'Optional. A plain link after the others, never a player.' },
      },
      {
        name: 'anchor',
        label: 'Link anchor',
        type: 'text',
        validate: (value: unknown) =>
          !value || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(value))
            ? true
            : 'Lowercase letters, numbers and single hyphens only.',
        admin: {
          description:
            'The part after # in a link straight to this album. Built from the artist and title when left blank. Changing it breaks links already shared.',
        },
      },
    ],
  },
]

/**
 * The List tab, which only a Roundup has.
 *
 * Sections exist because the year-end list is two lists: ten extreme records and
 * ten fringe ones, each counting down to its own number one. A list with no
 * halves is one section with the heading left blank.
 */
export const albumListTab: Tab = {
  name: 'list',
  label: 'The List',
  admin: {
    condition: (data) => data?.format === 'roundup',
  },
  description:
    'The albums. They run under whatever is in the Article tab, so use that for the introduction.',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'order',
          type: 'select',
          defaultValue: 'countdown',
          options: [
            { label: 'Countdown, ends on No. 1', value: 'countdown' },
            { label: 'Opens on No. 1', value: 'ascending' },
            { label: 'Unranked, no numbers', value: 'unranked' },
          ],
          admin: {
            width: '50%',
            description:
              'Albums appear on the page in the order they sit below. The numbers fill themselves in, so drag an album to move it up or down.',
          },
        },
        {
          name: 'recap',
          label: 'Finish with a recap',
          type: 'checkbox',
          defaultValue: true,
          admin: {
            width: '50%',
            description: 'A compact rundown of every album after the last entry.',
          },
        },
      ],
    },
    {
      name: 'sections',
      type: 'array',
      labels: { singular: 'Section', plural: 'Sections' },
      admin: {
        description: 'One for each half of the list, e.g. Extreme and Fringe. Each is numbered on its own.',
        components: { RowLabel: '/components/admin/ListRowLabel#SectionLabel' },
      },
      fields: [
        {
          name: 'heading',
          type: 'text',
          validate: noEmDash,
          admin: { description: 'e.g. Extreme. Leave blank if the list has only one section.' },
        },
        {
          name: 'intro',
          type: 'textarea',
          validate: noEmDash,
          admin: { description: 'Optional. A line or two under the heading.' },
        },
        {
          name: 'unranked',
          label: 'No numbers in this section',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description: 'For honorable mentions under a ranked list. The other sections keep their numbers.',
          },
        },
        {
          name: 'entries',
          label: 'Albums',
          type: 'array',
          labels: { singular: 'Album', plural: 'Albums' },
          admin: {
            components: { RowLabel: '/components/admin/ListRowLabel#EntryLabel' },
          },
          fields: entryFields,
        },
      ],
    },
    {
      name: 'outro',
      type: 'richText',
      editor: copyEditor(),
      validate: copyValidate,
      admin: { description: 'Optional. The sign-off, after the last album.' },
    },
  ],
}
