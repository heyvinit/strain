'use client'

import { useEffect, useState } from 'react'
import { cx } from '@/utils/cx'

/** Phones only: keeps the sign-up button in thumb reach while no other one is on screen. Mark the others with data-start. */
export default function StickyStart({ children }: { children: React.ReactNode }) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const visible = new Set<Element>()
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      setShown(visible.size === 0)
    })
    document.querySelectorAll('[data-start]').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <div
      inert={!shown}
      className={cx(
        'tab-bar fixed inset-x-0 bottom-0 z-50 bg-linear-to-t from-background-full from-60% to-transparent px-5 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))] transition-[translate,visibility] duration-300 ease-out motion-reduce:transition-none lg:hidden',
        !shown && 'invisible translate-y-full',
      )}
    >
      {children}
    </div>
  )
}
