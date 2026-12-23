import type { Tab } from 'payload'
import { noEmDash } from './slug'

/**
 * What search results and share cards say, for the pieces where the headline and
 * the cover are not the right answer. Every field is optional, and a blank one
 * falls back to what the page did before this tab existed.
 */
export const searchTab: Tab = {
  name: 'seo',
  label: 'Search and sharing',
  description:
    'Leave this alone for reviews and interviews. The headline, excerpt and cover art already fill it in.',
  fields: [
    {
      name: 'title',
      type: 'text',
      validate: noEmDash,
      admin: {
        description: 'The browser tab and search result title. "| P4LEHORSE" is added for you.',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      maxLength: 200,
      validate: noEmDash,
      admin: { description: 'Under 155 characters is the safe length for search results.' },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Share card, 1200 by 630. Used exactly as uploaded, never cropped.' },
    },
  ],
}
