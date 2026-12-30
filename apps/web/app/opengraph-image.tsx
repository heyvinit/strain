/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const alt = 'myrace.fyi: one link for every race you run'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const dataUri = async (path: string, type: string) =>
  `data:${type};base64,${(await readFile(join(process.cwd(), 'public', path))).toString('base64')}`

/** What a shared myrace.fyi link looks like in a chat or a feed. */
export default async function Image() {
  const [logo, photo] = await Promise.all([
    dataUri('myrace-logo.svg', 'image/svg+xml'),
    dataUri('race-fallbacks/running/1.jpg', 'image/jpeg'),
  ])

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#fff', padding: 28 }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 640, padding: '32px 36px' }}>
          <img src={logo} width={233} height={40} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 88, lineHeight: 1, letterSpacing: '-0.05em', color: '#0a0a0a' }}>One link for every race you run</div>
            <div style={{ display: 'flex', marginTop: 28, fontSize: 28, lineHeight: 1.35, color: '#5c5c5c' }}>Next start line, PBs and official results on one page.</div>
          </div>
        </div>
        <img src={photo} width={504} height={574} style={{ borderRadius: 36, objectFit: 'cover' }} />
      </div>
    ),
    size,
  )
}
