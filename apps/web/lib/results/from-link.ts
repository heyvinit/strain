/** Sites that turn away automated readers on purpose. We don't try; the athlete fills the race in. */
const CLOSED: Record<string, string> = {
  'runizen.com': 'Runizen',
  'itra.run': 'ITRA',
  'multisportaustralia.com.au': 'Multisport Australia',
  'sportsplits.com': 'SportSplits',
}

const parse = (url: string) => { try { return new URL(url) } catch { return null } }

export function closedSite(url: string): string | undefined {
  const host = parse(url)?.hostname.toLowerCase().replace(/^www\./, '')
  return host && CLOSED[host]
}

const title = (s: string) => s.replace(/[-_+.]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/(?<![\p{L}\d’'])\p{Ll}/gu, c => c.toUpperCase())

/** What a result link says by itself, for when its page can't be read. */
export function fromLink(url: string): { raceName: string; distance: string; bibNumber: string } {
  const none = { raceName: '', distance: '', bibNumber: '' }
  const link = parse(url)
  if (!link) return none

  // Sports Timing Solutions packs the event and bib into the link
  if (/(^|\.)sportstimingsolutions\.in$/i.test(link.hostname)) {
    try {
      const bytes = Uint8Array.from(atob(link.searchParams.get('q') ?? ''), c => c.charCodeAt(0))
      const q = JSON.parse(new TextDecoder().decode(bytes))
      return { ...none, raceName: String(q.e_name ?? '').trim(), bibNumber: String(q.bibNo ?? '').trim() }
    } catch {
      return none
    }
  }

  // ITRA: /Races/RaceResults/Solang.SkyUltra.30k/2023/87307
  const itra = link.pathname.match(/\/RaceResults\/([^/]+)\/(20\d\d)(?:\/|$)/i)
  if (/(^|\.)itra\.run$/i.test(link.hostname) && itra) {
    const name = title(decodeURIComponent(itra[1]).replace(/([a-z])([A-Z])/g, '$1 $2'))
    return { ...none, raceName: `${name} ${itra[2]}`, distance: distanceIn(name) }
  }

  // A race name spelled out, such as /sydney-marathon-2026/. The last one is the most specific.
  const words = link.pathname.split('/')
    .filter(s => /^[a-z]{2,}([-_+][a-z0-9]+)+$/i.test(s) && /marathon|run|race|triathlon|hyrox|half|ultra/i.test(s) && !/results?$/i.test(s))
    .pop()
  const raceName = words ? title(words) : ''
  return { ...none, raceName, distance: distanceIn(raceName) }
}

/** Only a distance written as a number: "Delhi Half Marathon" also has a 10K. */
function distanceIn(name: string): string {
  const km = name.match(/\b(\d{1,3})\s?k(?:m)?\b/i)
  return km ? `${km[1]}K` : ''
}
