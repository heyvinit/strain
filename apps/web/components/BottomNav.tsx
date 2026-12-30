'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'motion/react'
import { RiAddLine, RiHome5Line, RiImageLine, RiUser3Line } from '@remixicon/react'
import { cx } from '@/utils/cx'

const NAV = [
  { href: '/dashboard', icon: RiHome5Line, label: 'Home', match: (p: string) => p === '/dashboard' || p === '/demo/dashboard' || p.startsWith('/dashboard/races') },
  { href: '/dashboard/add', icon: RiAddLine, label: 'Add', match: (p: string) => p.startsWith('/dashboard/add') },
  { href: '/dashboard/card', icon: RiImageLine, label: 'Cards', match: (p: string) => p.startsWith('/dashboard/card') },
  { href: '/dashboard/profile', icon: RiUser3Line, label: 'Page', match: (p: string) => p.startsWith('/dashboard/profile') || p.startsWith('/dashboard/passport') },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className="tab-bar fixed inset-x-0 bottom-0 z-50 flex justify-center px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
      <ul className="pointer-events-auto flex gap-1 rounded-3xl bg-neutral-950 p-1.5 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.5)]">
        {NAV.map(({ href, icon: Icon, label, match }) => {
          const active = match(pathname)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cx('relative flex h-12 w-[clamp(60px,19vw,76px)] flex-col select-none items-center justify-center gap-0.5 rounded-[18px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white', active ? 'text-neutral-950' : 'text-white/70 hover:text-white')}
              >
                {active && <motion.span layoutId="nav-active" transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-[18px] bg-white" />}
                <Icon className="relative size-5" aria-hidden />
                <span className="relative text-caption-1-medium">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
