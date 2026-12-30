'use client'

import { useId, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { RiArrowDownSLine } from '@remixicon/react'
import { countryToFlag } from '@/lib/countries'
import { resolveUserTheme } from '@/lib/passport-themes'
import { cx } from '@/utils/cx'
import type { PassportStats, PassportUser } from './PassportCard'
import PassportFlip from './PassportFlip'

/** The passport on a phone: a slim strip under the name that opens to the full card, so the next race stays in view. */
export default function PassportPeek({ user, stats, username, qrSvg, children }: {
  user: PassportUser
  stats: PassportStats
  username: string
  qrSvg: string
  /** Shown under the open card. */
  children?: React.ReactNode
}) {
  const theme = resolveUserTheme(user.passport_theme)
  const reduceMotion = useReducedMotion()
  const id = useId()
  const [open, setOpen] = useState(false)
  const flags = stats.countries.flatMap(country => {
    const flag = countryToFlag(country)
    return flag ? [{ country, flag }] : []
  })
  const facts = [
    `${stats.completed} ${stats.completed === 1 ? 'race' : 'races'}`,
    stats.since && `since ${stats.since}`,
  ].filter(Boolean).join(' ')

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(o => !o)}
        className={cx(
          'no-shrink flex w-full items-center gap-3 rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2',
          open ? 'min-h-11 text-text-secondary' : 'min-h-16 px-4 py-3 text-white',
        )}
        style={open ? undefined : { backgroundImage: theme.texture ? `${theme.texture}, ${theme.gradient}` : theme.gradient }}
      >
        {open ? <span className="flex-1 text-body-medium">Hide passport</span> : <>
        <span className="min-w-0 flex-1">
          <span className="block text-body-semibold" style={{ color: theme.accent }}>Athlete passport</span>
          <span className="block text-body-regular text-white/80">{facts}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[18px]">
          {flags.slice(0, 3).map(f => <span key={f.country} role="img" aria-label={f.country}>{f.flag}</span>)}
          {flags.length > 3 && <span className="text-body-medium text-white/80">+{flags.length - 3}</span>}
        </span>
        </>}
        <RiArrowDownSLine aria-hidden className={cx('size-6 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
      </button>

      <div id={id} hidden={!open}>
        {open && (
          <motion.div
            className="mx-auto flex max-w-[380px] flex-col gap-6 pt-2"
            initial={reduceMotion ? false : { opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          >
            <PassportFlip user={user} stats={stats} username={username} qrSvg={qrSvg} />
            {children}
          </motion.div>
        )}
      </div>
    </div>
  )
}
