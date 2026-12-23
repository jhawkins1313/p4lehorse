import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

import { slugify } from '../../../fields/slug'
import { signedInEditor } from '../../../lib/preview'

/**
 * Where the admin's Preview button goes. It turns draft mode on for somebody who
 * is signed in and sends them to the article. Anybody else gets the login page.
 *
 * Only a slug is accepted, never a path, so this cannot be used to bounce a
 * visitor to an address of somebody else's choosing.
 */
export async function GET(request: Request) {
  const slug = slugify(new URL(request.url).searchParams.get('slug') || '')
  if (!(await signedInEditor())) redirect('/admin/login')

  const draft = await draftMode()
  draft.enable()
  redirect(slug ? `/posts/${slug}` : '/')
}
