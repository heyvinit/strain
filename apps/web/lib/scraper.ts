import axios from 'axios'
import * as cheerio from 'cheerio'
import { RaceData, ScrapeResult } from './types'
import { parseWebscorer } from './parsers/webscorer'
import { parseRaceResult } from './parsers/raceresult'
import { parseAthlinks } from './parsers/athlinks'
import { parseIfinish } from './parsers/ifinish'
import { parseSportstiming } from './parsers/sportstiming'

import { isLeaderboard, parseGeneric } from './parsers/generic'
import { parseJson } from './parsers/json'
import { parseYoddha } from './parsers/yoddha'
import { parseNyrr } from './parsers/nyrr'
import { htmlToLines, parseText, toIsoDate } from './parsers/text'
import { nameKey, parseLeaderboard } from './parsers/leaderboard'
import { assertPublicUrl } from './public-url'

// ─── Field cleaners ───────────────────────────────────────────────────────────

function extractTime(raw: string): string {
  const m = raw.match(/\b(\d{1,2}:\d{2}:\d{2})\b/)
  return m ? m[1] : raw.trim()
}

function extractPace(raw: string): string {
  const matches = [...raw.matchAll(/\b(\d{1,2}:\d{2})\b/g)]
  for (const m of matches) {
    const idx = m.index ?? 0
    const before = raw[idx - 1]
    const after = raw[idx + m[0].length]
    if (before === ':' || after === ':') continue
    return m[1].replace(/^0(\d)/, '$1')
  }
  return raw.trim()
}

function extractNumber(raw: string): string {
  const m = raw.match(/\b(\d+)\b/)
  return m ? m[1] : raw.trim()
}

function extractPosition(raw: string): string {
  const m = raw.match(/(\d+)\s*[\/of]\s*(\d+)/i) || raw.match(/\b(\d+)\b/)
  return m ? m[0] : raw.trim()
}

function cleanRaceData(data: RaceData): RaceData {
  return {
    ...data,
    raceName: data.raceName.trim(),
    // The date field on the add screen only accepts YYYY-MM-DD
    raceDate: toIsoDate(data.raceDate),
    runnerName: data.runnerName.trim(),
    // Every bib has a number in it. Without one, a name or heading was picked up by mistake
    bibNumber: /\d/.test(data.bibNumber ?? '') ? extractNumber(data.bibNumber) : '',
    netTime: data.netTime ? extractTime(data.netTime) : '',
    gunTime: data.gunTime ? extractTime(data.gunTime) : undefined,
    pace: data.pace ? extractPace(data.pace) : undefined,
    overallPosition: data.overallPosition ? extractPosition(data.overallPosition) : undefined,
    categoryPosition: data.categoryPosition ? extractPosition(data.categoryPosition) : undefined,
    category: data.category?.trim() || undefined,
    distance: data.distance?.trim() || '',
  }
}

// ─── Platform detection ───────────────────────────────────────────────────────

type Platform =
  | 'webscorer'
  | 'raceresult'
  | 'athlinks'
  | 'ifinish'
  | 'sportstiming'
  | 'nyrr'
  | 'yoddha'
  | 'runsignup'
  | 'chronotrack'
  | 'generic'

// Platforms whose static HTML already has all data (Axios is fine, fast)
const STATIC_PLATFORMS: Platform[] = ['webscorer', 'athlinks']

// Platforms that are definitely JS-rendered SPAs — always use Puppeteer
const JS_PLATFORMS: Platform[] = ['ifinish', 'raceresult', 'runsignup', 'chronotrack']

// Platforms handled via direct API calls (no HTML fetching needed)
const API_PLATFORMS: Platform[] = ['nyrr', 'sportstiming', 'yoddha']

function detectPlatform(hostname: string): Platform {
  if (hostname.includes('webscorer.com')) return 'webscorer'
  if (hostname.includes('raceresult.com')) return 'raceresult'
  if (hostname.includes('athlinks.com')) return 'athlinks'
  if (hostname.includes('ifinish.in')) return 'ifinish'
  if (hostname.includes('sportstimingsolutions.in')) return 'sportstiming'
  if (hostname.includes('nyrr.org')) return 'nyrr'
  if (hostname.includes('theyoddharace.com')) return 'yoddha'
  if (hostname.includes('runsignup.com')) return 'runsignup'
  if (hostname.includes('chronotrack.com') || hostname.includes('haku.co')) return 'chronotrack'
  return 'generic'
}

// ─── Fetching ─────────────────────────────────────────────────────────────────

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  Connection: 'keep-alive',
  'Upgrade-Insecure-Requests': '1',
}

async function fetchWithAxios(url: string, timeout = 15000): Promise<string> {
  const response = await axios.get(url, {
    headers: HEADERS,
    timeout,
    maxRedirects: 5,
    responseType: 'text',
  })
  return response.data as string
}

async function launchBrowser() {
  const isVercel = !!process.env.VERCEL
  if (isVercel) {
    const chromium = await import('@sparticuz/chromium')
    const puppeteer = await import('puppeteer-core')
    return puppeteer.default.launch({
      args: chromium.default.args,
      executablePath: await chromium.default.executablePath(),
      headless: true,
    })
  } else {
    const puppeteer = await import('puppeteer')
    return puppeteer.default.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
    })
  }
}

interface RenderedPage { html: string; text: string; json: unknown[] }

/** `ready` matches the text that shows the page has loaded: a finish time, unless told otherwise. */
async function fetchWithPuppeteer(url: string, ready = '\\d{1,2}:\\d{2}:\\d{2}|\\d{2}:\\d{2}\\.\\d', wait = 15000): Promise<RenderedPage> {
  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    await page.setUserAgent(HEADERS['User-Agent'])
    await page.setViewport({ width: 390, height: 844 })

    // The data the page loads for itself, in case its text can't be followed
    const json: unknown[] = []
    page.on('response', async res => {
      if (json.length >= 20 || !['xhr', 'fetch'].includes(res.request().resourceType())) return
      if (!/json/.test(res.headers()['content-type'] ?? '')) return
      const body = await res.text().catch(() => '')
      if (body.length < 1_000_000) try { json.push(JSON.parse(body)) } catch { /* not JSON after all */ }
    })

    // Only the text matters, and nothing on the page may reach a private address.
    await page.setRequestInterception(true)
    page.on('request', async req => {
      try {
        if (['image', 'media', 'font'].includes(req.resourceType())) return await req.abort()
        if (/^https?:/.test(req.url())) await assertPublicUrl(req.url())
        await req.continue()
      } catch {
        await req.abort().catch(() => {})
      }
    })

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 })
    // Ready as soon as a finish time is on screen, rather than when the network goes quiet
    await page
      .waitForFunction((re: string) => new RegExp(re).test(document.body?.innerText ?? ''), { timeout: wait }, ready)
      .catch(() => {})
    await new Promise(r => setTimeout(r, 800))
    return { html: await page.content(), text: await page.evaluate(() => document.body?.innerText ?? ''), json }
  } finally {
    await browser.close()
  }
}

// Check if Axios HTML is clearly just a JS shell (fast sanity check)
function looksLikeJsShell(html: string): boolean {
  const $ = cheerio.load(html)
  $('script, style, head').remove()
  const text = $('body').text().replace(/\s+/g, ' ').trim()
  // Plainly empty
  if (text.length < 600) return true
  // Angular/Vue/Handlebars template syntax — data not yet rendered
  if ((text.match(/\{\{[\s\S]*?\}\}/g) || []).length > 4) return true
  // React placeholder
  if (/enable javascript/i.test(text) && text.length < 2000) return true
  return false
}

async function fetchHtml(
  url: string,
  platform: Platform
): Promise<{ html: string; text?: string; json?: unknown[]; usedPuppeteer: boolean }> {
  // Known JS platforms: skip Axios entirely, go straight to Puppeteer
  if (JS_PLATFORMS.includes(platform)) {
    console.log(`[scraper] Known JS platform (${platform}), using Puppeteer directly`)
    return { ...(await fetchWithPuppeteer(url)), usedPuppeteer: true }
  }

  // Known static platforms: Axios only, no Puppeteer fallback needed
  if (STATIC_PLATFORMS.includes(platform)) {
    try {
      return { html: await fetchWithAxios(url), usedPuppeteer: false }
    } catch (err: unknown) {
      throw axiosError(err)
    }
  }

  // Generic unknown platform — try Axios first, then Puppeteer if it looks like a JS shell
  let axiosHtml = ''
  try {
    axiosHtml = await fetchWithAxios(url)
  } catch (err: unknown) {
    throw axiosError(err)
  }

  if (!looksLikeJsShell(axiosHtml)) {
    console.log('[scraper] Static HTML looks good, using Axios result')
    return { html: axiosHtml, usedPuppeteer: false }
  }

  console.log('[scraper] Static HTML is a JS shell, falling back to Puppeteer...')
  try {
    return { ...(await fetchWithPuppeteer(url)), usedPuppeteer: true }
  } catch {
    // Puppeteer failed — return the Axios HTML anyway and let the parser try
    console.log('[scraper] Puppeteer also failed, using Axios HTML as last resort')
    return { html: axiosHtml, usedPuppeteer: false }
  }
}

function axiosError(err: unknown): Error {
  const e = err as { code?: string; response?: { status: number } }
  if (e.response?.status === 403 || e.response?.status === 401)
    return new Error('This page requires login or is blocking automated access.')
  if (e.code === 'ENOTFOUND' || e.code === 'ECONNREFUSED')
    return new Error('Could not reach this website. Please check the URL.')
  return new Error('Failed to fetch the page. The site may be temporarily down.')
}

// ─── Reading ──────────────────────────────────────────────────────────────────

async function readPage(html: string, text: string | undefined, url: string, platform: Platform, athlete: string, json: unknown[] = []): Promise<ScrapeResult> {
  const $ = cheerio.load(html)

  let result: ScrapeResult | null = null
  switch (platform) {
    case 'webscorer':  result = parseWebscorer($, url); break
    case 'raceresult': result = parseRaceResult($, url); break
    case 'athlinks':   result = parseAthlinks($, url); break
    case 'ifinish':    result = parseIfinish($, url); break
  }
  if (result?.success && result.data?.netTime) return result
  if (result?.isLeaderboardPage || isLeaderboard($)) {
    const own = parseLeaderboard($, url, athlete)
    if (own) return { success: true, data: own }
    return { success: false, isLeaderboardPage: true, error: 'leaderboard' }
  }

  const headings = [
    $('meta[property="og:title"]').attr('content'), $('title').text(),
    ...$('h1, h2').map((_, el) => $(el).text()).get().slice(0, 6),
  ].map(h => (h ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean)
  const data = parseText(text ? text.split('\n') : htmlToLines($), url, headings)
  const loaded = parseJson(json, url, athlete)
  if (data) {
    // Same result in the page's own data: it often has the race's name and date when the page doesn't
    const same = loaded && nameKey(loaded.runnerName) === nameKey(data.runnerName) ? loaded : null
    return { success: true, data: { ...data, raceName: data.raceName || same?.raceName || '', raceDate: data.raceDate || same?.raceDate || '' } }
  }
  if (loaded) return { success: true, data: loaded }

  // Labels didn't match: last resort is the AI reader
  return parseGeneric($, url, html)
}

// ─── Event pages ──────────────────────────────────────────────────────────────

/** Opens an organiser's page for an upcoming race. */
export async function openEventPage(raw: string): Promise<{ html: string; text?: string }> {
  const url = /^https?:/i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`
  await assertPublicUrl(url)
  // A site that refuses simple requests may still open in a browser; one that never answers won't
  const html = await fetchWithAxios(url, 9000).catch(error => {
    if (error?.response) return ''
    throw error
  })
  if (html && !looksLikeJsShell(html)) return { html }
  return fetchWithPuppeteer(url, '\\b20\\d\\d\\b', 6000).catch(error => {
    if (html) return { html }
    throw error
  })
}

/** mysamay's result page leaves out the race itself, so its name and date come from the event. */
async function addMysamayEvent(data: RaceData, url: string): Promise<RaceData> {
  const id = url.match(/mysamay\.in\/race\/results\/([\w-]+)/i)?.[1]
  if (!id || (data.raceName && data.raceDate)) return data
  try {
    const res = await axios.get(`https://mysamay.in/events-srv/events/${id}`, { headers: HEADERS, timeout: 8000 })
    const event = res.data?.data
    return {
      ...data,
      // "New Delhi Marathon 26"
      raceName: data.raceName || String(event?.name ?? '').replace(/\s(\d\d)$/, ' 20$1'),
      raceDate: data.raceDate || String(event?.eventDate ?? '').slice(0, 10),
    }
  } catch {
    return data
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────

/** `athlete` is the signed-in person's name, used to find them in a full results list. */
export async function scrapeRaceResult(url: string, athlete = ''): Promise<ScrapeResult> {
  let normalizedUrl = url.trim()
  if (!normalizedUrl.startsWith('http')) normalizedUrl = 'https://' + normalizedUrl

  let urlObj: URL
  try {
    urlObj = new URL(normalizedUrl)
  } catch {
    return { success: false, error: 'Invalid URL format. Please check the link and try again.' }
  }

  const hostname = urlObj.hostname.toLowerCase()
  const platform = detectPlatform(hostname)

  // API-based platforms: call their API directly, no HTML fetching needed
  if (API_PLATFORMS.includes(platform)) {
    console.log(`[scraper] API platform (${platform}), skipping HTML fetch`)
    let result: ScrapeResult
    if (platform === 'nyrr') result = await parseNyrr(normalizedUrl)
    else if (platform === 'sportstiming') result = await parseSportstiming(normalizedUrl)
    else if (platform === 'yoddha') result = await parseYoddha(normalizedUrl)
    else result = { success: false, error: 'Unknown API platform.' }
    if (result.success && result.data) result.data = cleanRaceData(result.data)
    return result
  }

  try {
    await assertPublicUrl(normalizedUrl)
  } catch {
    return { success: false, error: 'Could not reach this website. Please check the URL.' }
  }

  let html: string
  let text: string | undefined
  let json: unknown[] | undefined
  let usedPuppeteer = false

  try {
    const fetched = await fetchHtml(normalizedUrl, platform)
    html = fetched.html
    text = fetched.text
    json = fetched.json
    usedPuppeteer = fetched.usedPuppeteer
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Failed to fetch the page.' }
  }

  console.log(`[scraper] platform=${platform} puppeteer=${usedPuppeteer} html=${html.length}`)

  let result = await readPage(html, text, normalizedUrl, platform, athlete, json)

  // The plain page held no result, or only part of one: open it in a browser and read it again.
  if (!usedPuppeteer && (!result.success || (platform === 'generic' && !result.data?.bibNumber))) {
    try {
      const page = await fetchWithPuppeteer(normalizedUrl)
      const second = await readPage(page.html, page.text, normalizedUrl, platform, athlete, page.json)
      if (second.success) result = second
    } catch (err) {
      console.error('[scraper] browser retry failed', err)
    }
  }

  if (!result.success && result.isLeaderboardPage) {
    return {
      success: false,
      isLeaderboardPage: true,
      error:
        "This link shows the full race leaderboard, not your individual result. Please find your specific result — search for your name or BIB number on the race website — then paste that individual link here.",
    }
  }

  if (result.success && result.data) {
    result.data = cleanRaceData(await addMysamayEvent(result.data, normalizedUrl))
  }

  return result
}
