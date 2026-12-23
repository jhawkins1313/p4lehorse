import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

/**
 * Back to what the public sees. The homepage rather than the article, because an
 * article that is still a draft is a 404 from here on.
 */
export async function GET() {
  const draft = await draftMode()
  draft.disable()
  redirect('/')
}
