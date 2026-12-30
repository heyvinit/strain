export interface ProfileLink {
  label: string
  url: string
}

export const MAX_LINKS = 8
export const MAX_BIO = 160

/** Accepts "instagram.com/me" or a full URL. Only http(s) is allowed, since these render as links. */
export function normalizeUrl(input: string): string | null {
  const raw = input.trim()
  if (!raw) return null
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return url.hostname.includes('.') ? url.toString() : null
  } catch {
    return null
  }
}

/** Reads the stored JSON defensively: the column may not exist yet. */
export function parseLinks(value: unknown): ProfileLink[] {
  if (!Array.isArray(value)) return []
  return value.flatMap(item => {
    const url = typeof item?.url === 'string' ? normalizeUrl(item.url) : null
    const label = typeof item?.label === 'string' ? item.label.trim() : ''
    return url ? [{ url, label: label || new URL(url).hostname.replace(/^www\./, '') }] : []
  }).slice(0, MAX_LINKS)
}

export type SocialKind = 'instagram' | 'strava' | 'youtube' | 'x' | 'tiktok'

export function socialKind(url: string): SocialKind | null {
  const host = new URL(url).hostname.replace(/^(www|m)\./, '')
  if (host === 'instagram.com') return 'instagram'
  if (host === 'strava.com' || host === 'strava.app.link') return 'strava'
  if (host === 'youtube.com' || host === 'youtu.be') return 'youtube'
  if (host === 'x.com' || host === 'twitter.com') return 'x'
  if (host === 'tiktok.com') return 'tiktok'
  return null
}
