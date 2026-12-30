import type { Metadata } from 'next'
import AthletePage from '@/components/AthletePage'
import { DEMO_USER, demoRaces } from '@/lib/demo'
import { qrToSvg } from '@/lib/qr'

export const metadata: Metadata = { title: 'Example athlete page | myrace.fyi' }
export const dynamic = 'force-dynamic' // The countdown depends on today.

export default async function DemoPage() {
  return <AthletePage user={DEMO_USER} races={demoRaces()} qrSvg={await qrToSvg('https://myrace.fyi/demo', '#0a0a0a')} basePath="/demo" />
}
