'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { RiAddLine, RiArrowDownSLine, RiArrowUpSLine, RiDeleteBinLine } from '@remixicon/react'
import { Button } from '@/components/base/buttons/button'
import { Input } from '@/components/base/input/input'
import { toast } from '@/components/base/toast/toast'
import { MAX_BIO, MAX_LINKS, normalizeUrl } from '@/lib/links'
import type { ProfileLink } from '@/lib/links'

type Draft = ProfileLink & { id: number }

/** Bio, club and links: everything on the public page that does not come from a race. */
export default function PageEditor({ bio: initialBio, clubName: initialClub, links: initialLinks }: { bio: string; clubName: string; links: ProfileLink[] }) {
  const router = useRouter()
  const [bio, setBio] = useState(initialBio)
  const [clubName, setClubName] = useState(initialClub)
  const [links, setLinks] = useState<Draft[]>(() => initialLinks.map((link, id) => ({ ...link, id })))
  const [nextId, setNextId] = useState(initialLinks.length)
  const [checked, setChecked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const patch = (id: number, change: Partial<ProfileLink>) => setLinks(all => all.map(l => (l.id === id ? { ...l, ...change } : l)))

  function move(index: number, by: number) {
    setLinks(all => {
      const next = [...all]
      ;[next[index], next[index + by]] = [next[index + by], next[index]]
      return next
    })
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const used = links.filter(l => l.url.trim() || l.label.trim())
    setLinks(used)
    setChecked(true)
    if (used.some(l => !normalizeUrl(l.url))) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/user/page', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio, clubName, links: used.map(({ label, url }) => ({ label, url })) }),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.error)
      toast.success('Page saved')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Your page could not be saved. Check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-6">
      <div>
        <label htmlFor="bio" className="mb-1 block text-body-medium">Bio</label>
        <textarea
          id="bio" rows={3} maxLength={MAX_BIO} value={bio} onChange={e => setBio(e.target.value)} aria-describedby="bio-count"
          placeholder="What you race and what you’re chasing"
          className="w-full resize-none rounded-2lg border border-border-button-default bg-background-primary-default p-3 text-body-regular shadow-xs outline-none placeholder:text-text-secondary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        />
        <p id="bio-count" className="text-right text-caption-1-medium text-text-secondary tabular-nums">{bio.length}/{MAX_BIO}</p>
      </div>

      <Input label="Club" value={clubName} onChange={setClubName} maxLength={60} placeholder="Your run or tri club" />

      <fieldset>
        <legend className="text-body-medium">Links</legend>
        <p className="mb-3 text-body-regular text-text-secondary">Instagram, Strava, YouTube, X and TikTok show as icons. Anything else gets its own button.</p>
        <ul className="flex flex-col gap-2">
          {links.map((link, index) => {
            const invalid = checked && !normalizeUrl(link.url)
            const name = link.label || `link ${index + 1}`
            return (
              <li key={link.id} className="flex flex-col gap-2 rounded-2xl bg-background-secondary-default p-3">
                <Input aria-label={`Address of ${name}`} type="url" value={link.url} onChange={url => patch(link.id, { url })} isInvalid={invalid} errorMessage="Enter a web address, like instagram.com/you" placeholder="instagram.com/you" />
                <Input aria-label={`Title of ${name}`} value={link.label} onChange={label => patch(link.id, { label })} maxLength={60} placeholder="Title, like Coaching" />
                <div className="flex justify-end gap-1">
                  <Button variant="secondary" iconOnly aria-label={`Move ${name} up`} leadingIcon={RiArrowUpSLine} disabled={index === 0} onClick={() => move(index, -1)} className="size-11" />
                  <Button variant="secondary" iconOnly aria-label={`Move ${name} down`} leadingIcon={RiArrowDownSLine} disabled={index === links.length - 1} onClick={() => move(index, 1)} className="size-11" />
                  <Button variant="secondary" iconOnly aria-label={`Remove ${name}`} leadingIcon={RiDeleteBinLine} onClick={() => setLinks(all => all.filter(l => l.id !== link.id))} className="size-11" />
                </div>
              </li>
            )
          })}
        </ul>
        {links.length < MAX_LINKS && (
          <Button variant="secondary" leadingIcon={RiAddLine} className="mt-2 h-11 w-full" onClick={() => { setLinks(all => [...all, { id: nextId, label: '', url: '' }]); setNextId(n => n + 1) }}>
            Add a link
          </Button>
        )}
      </fieldset>

      {error && <p role="alert" className="text-body-regular text-text-destructive">{error}</p>}
      <Button type="submit" disabled={saving} className="h-12 w-full">{saving ? 'Saving…' : 'Save page'}</Button>
    </form>
  )
}
