import React from 'react'

type JsonLdData = Record<string, unknown> | Array<Record<string, unknown>>

/**
 * Renders schema.org structured data. `<` is escaped so that text from the CMS (titles, bios)
 * can never close the script element early.
 */
export function JsonLd({ data }: { data: JsonLdData | null | undefined }) {
  if (!data || (Array.isArray(data) && data.length === 0)) return null

  const json = JSON.stringify(data).replace(/</g, '\\u003c')

  return <script dangerouslySetInnerHTML={{ __html: json }} type="application/ld+json" />
}
