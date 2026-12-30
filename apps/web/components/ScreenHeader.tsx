'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { RiArrowLeftLine } from '@remixicon/react'

const BACK = 'no-shrink -ml-2 grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-background-secondary-default focus-visible:ring-2 focus-visible:ring-border-focus-ring'

/** The bar at the top of an inner screen. It stays put while the screen scrolls, so back is always in reach. */
export default function ScreenHeader({ title, backHref, onBack, action }: {
  title: string
  /** Where back goes. Without it, or onBack, it returns to the last screen. */
  backHref?: string
  onBack?: () => void
  action?: React.ReactNode
}) {
  const router = useRouter()
  const icon = <RiArrowLeftLine className="size-6" aria-hidden />

  return (
    <header className="sticky top-0 z-40 -mx-5 mb-4 flex min-h-14 items-center gap-1 bg-background-full/95 px-5 py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]">
      {backHref
        ? <Link href={backHref} aria-label="Back" className={BACK}>{icon}</Link>
        : <button type="button" aria-label="Back" onClick={onBack ?? (() => router.back())} className={BACK}>{icon}</button>}
      <h1 className="min-w-0 flex-1 truncate text-[18px] leading-7 font-semibold tracking-tight text-text-primary">{title}</h1>
      {action}
    </header>
  )
}
