'use client'

import { RiCalendarEventLine } from '@remixicon/react'
import { Button } from '@/components/base/buttons/button'

const escapeIcs = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')

/** Saves the race as an all-day calendar event (.ics), which Apple, Google and Outlook all open. */
export default function CalendarButton({ id, name, date, place, className }: {
  id: string
  name: string
  date: string
  place: string
  className?: string
}) {
  function save() {
    const compact = (iso: string) => iso.replace(/-/g, '')
    const nextDay = new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
    const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//myrace.fyi//EN', 'BEGIN:VEVENT',
      `UID:${id}@myrace.fyi`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(date)}`, `DTEND;VALUE=DATE:${compact(nextDay)}`,
      `SUMMARY:${escapeIcs(name)}`, ...(place ? [`LOCATION:${escapeIcs(place)}`] : []),
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n')
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: 'race.ics' })
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <Button variant="secondary" leadingIcon={RiCalendarEventLine} onClick={save} className={className}>Add to calendar</Button>
}
