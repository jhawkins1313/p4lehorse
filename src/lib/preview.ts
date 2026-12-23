import { draftMode, headers } from 'next/headers'

import { payloadClient } from './site'

/** Whoever is signed in to the admin on this request, or null. */
export const signedInEditor = async (): Promise<any> => {
  const payload = await payloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return user
}

/**
 * The signed-in editor, when this request is a draft preview.
 *
 * Draft mode alone is not enough to show a draft. Its cookie outlives the admin
 * session, so the session is checked again on every preview request. The order
 * matters too: reading headers() makes a page dynamic, and asking about draft
 * mode first is what leaves every ordinary visit on the cached page.
 */
export const previewEditor = async (): Promise<any> => {
  const { isEnabled } = await draftMode()
  return isEnabled ? signedInEditor() : null
}
