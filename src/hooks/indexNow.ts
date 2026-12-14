import type { CollectionAfterChangeHook } from 'payload'
import { after } from 'next/server'

import { isIndexNowEnabled, pingIndexNow } from '@/utilities/indexNow'

type SluggedDoc = { _status?: string | null; slug?: string | null }

/**
 * Tells IndexNow-enabled search engines that a public page changed. A no-op
 * unless INDEXNOW_KEY is set in production. Runs after the response when
 * possible, and never fails the save.
 */
export const indexNowAfterChange =
  (basePath: string): CollectionAfterChangeHook =>
  ({ context, doc, previousDoc, req }) => {
    if (context?.disableRevalidate || !isIndexNowEnabled()) return doc

    const current = doc as SluggedDoc
    const previous = previousDoc as SluggedDoc | undefined
    const paths = new Set<string>()

    if (current._status === 'published' && current.slug?.trim()) {
      paths.add(`${basePath}/${current.slug.trim()}`)
    }
    // An unpublished or renamed page should drop out of the index too.
    if (previous?._status === 'published' && previous.slug?.trim()) {
      paths.add(`${basePath}/${previous.slug.trim()}`)
    }
    if (paths.size === 0) return doc

    const ping = () =>
      pingIndexNow([...paths]).catch((error: unknown) => {
        req.payload.logger.warn({ err: error, msg: 'IndexNow ping failed' })
      })

    try {
      after(ping)
    } catch {
      // Outside a request scope (scripts, seeding): send it now without blocking.
      void ping()
    }

    return doc
  }
