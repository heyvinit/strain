'use client'

import { useRef, useState } from 'react'
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import PassportCard, { PassportSurface } from './PassportCard'
import type { PassportStats, PassportUser } from './PassportCard'
import { resolveUserTheme } from '@/lib/passport-themes'

const SPRING = { type: 'spring', stiffness: 170, damping: 22 } as const

/** The passport as an object: it leans toward the pointer, and a tap or a sideways throw turns it over to the QR code. */
export default function PassportFlip({ user, stats, username, qrSvg }: {
  /** Pass only passportUser(user): props of a client component are readable in the page source. */
  user: PassportUser
  stats: PassportStats
  username: string
  qrSvg: string
}) {
  const theme = resolveUserTheme(user.passport_theme)
  const reduceMotion = useReducedMotion()
  const [flipped, setFlipped] = useState(false)
  const panned = useRef(false)
  const rest = useRef(0)

  const turn = useMotionValue(0)
  const leanX = useSpring(0, { stiffness: 220, damping: 24 })
  const leanY = useSpring(0, { stiffness: 220, damping: 24 })
  const rotateY = useTransform(() => turn.get() + leanY.get())
  const glareX = useTransform(leanY, [-10, 10], [15, 85])
  const glareY = useTransform(leanX, [-8, 8], [85, 15])
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgb(255 255 255 / 0.18), transparent 55%)`

  function settle(degrees: number) {
    rest.current = degrees
    setFlipped(Math.abs(degrees / 180) % 2 === 1)
    if (reduceMotion) turn.set(degrees)
    else animate(turn, degrees, SPRING)
  }

  return (
    <div className="[perspective:1100px]">
      <motion.button
        type="button"
        aria-label={flipped ? 'Show the front of the passport' : `Show the QR code for ${user.name ?? username}`}
        className="no-shrink relative block w-full cursor-pointer touch-pan-y rounded-2xl text-left shadow-[0_18px_40px_-14px_rgb(0_0_0/0.45)] outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-4"
        style={{ rotateX: leanX, rotateY, transformStyle: 'preserve-3d' }}
        onPointerMove={event => {
          if (event.pointerType !== 'mouse' || reduceMotion) return
          const box = event.currentTarget.parentElement!.getBoundingClientRect()
          leanY.set(((event.clientX - box.left) / box.width - 0.5) * 20)
          leanX.set(((event.clientY - box.top) / box.height - 0.5) * -14)
        }}
        onPointerLeave={() => { leanX.set(0); leanY.set(0) }}
        onPanStart={() => { panned.current = true }}
        onPan={(_, info) => { if (!reduceMotion) turn.set(rest.current + info.offset.x * 0.55) }}
        onPanEnd={(_, info) => {
          const push = info.offset.x + info.velocity.x * 0.15
          settle(rest.current + (Math.abs(push) > 110 ? Math.sign(push) * 180 : 0))
          // The click that follows a drag must not flip it a second time.
          setTimeout(() => { panned.current = false }, 0)
        }}
        onClick={() => { if (!panned.current) settle(rest.current + 180) }}
      >
        <div className="[backface-visibility:hidden]" aria-hidden={flipped}>
          <PassportCard user={user} stats={stats} username={username} />
        </div>

        <div className="absolute inset-0 [transform:rotateY(180deg)] [backface-visibility:hidden]" aria-hidden={!flipped}>
          <PassportSurface theme={theme} className="h-full">
            <div className="flex h-full items-center gap-5 px-6">
              <div className="aspect-square h-[68%] shrink-0 rounded-xl bg-white p-2.5 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <div className="min-w-0">
                <p className="text-body-2-semibold">Scan to open</p>
                <p className="text-body-regular break-words text-white/60">myrace.fyi/{username}</p>
              </div>
            </div>
          </PassportSurface>
        </div>

        <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl [backface-visibility:hidden]" style={{ backgroundImage: glare }} />
      </motion.button>
    </div>
  )
}
