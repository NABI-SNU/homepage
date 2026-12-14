import { absoluteURL, getSiteURL } from './siteConfig'

/**
 * IndexNow (https://www.indexnow.org) lets Bing, Naver, Yandex and Seznam
 * recrawl a URL as soon as it changes. Disabled unless INDEXNOW_KEY is set
 * (8–128 characters of a-z, A-Z, 0-9 or "-"). The key is served at
 * /indexnow-key.txt, which the ping names as its keyLocation.
 */
export const INDEXNOW_KEY_PATH = '/indexnow-key.txt'

const KEY_PATTERN = /^[a-zA-Z0-9-]{8,128}$/

export const getIndexNowKey = (): string | null => {
  const key = process.env.INDEXNOW_KEY?.trim()
  return key && KEY_PATTERN.test(key) ? key : null
}

export const isIndexNowEnabled = (): boolean =>
  Boolean(getIndexNowKey()) &&
  process.env.NODE_ENV === 'production' &&
  !getSiteURL().includes('localhost')

export const pingIndexNow = async (paths: string[]): Promise<void> => {
  const key = getIndexNowKey()
  if (!key || !isIndexNowEnabled()) return

  const urlList = Array.from(new Set(paths.filter(Boolean).map((path) => absoluteURL(path))))
  if (urlList.length === 0) return

  const host = new URL(getSiteURL()).host
  const response = await fetch('https://api.indexnow.org/indexnow', {
    body: JSON.stringify({ host, key, keyLocation: absoluteURL(INDEXNOW_KEY_PATH), urlList }),
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    method: 'POST',
    signal: AbortSignal.timeout(5000),
  })

  if (!response.ok && response.status !== 202) {
    throw new Error(`IndexNow responded ${response.status}`)
  }
}
