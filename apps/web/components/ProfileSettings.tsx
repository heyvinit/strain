'use client'

import { useRef, useState } from 'react'
import { Pencil, Camera, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { Switch } from '@/components/base/switch/switch'
import { logout } from '@/app/actions'
import { compressImage } from '@/lib/compress-image'

interface Props {
  name: string | null
  username: string
  avatarUrl: string | null
  email: string | null
  emailPreRace: boolean
  emailPostRace: boolean
}

export default function ProfileSettings({ name, username, avatarUrl, email, emailPreRace, emailPostRace }: Props) {
  // Avatar
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [currentAvatar, setCurrentAvatar] = useState(avatarUrl)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarError, setAvatarError] = useState('')

  // Email edit
  const [editingEmail, setEditingEmail] = useState(false)
  const [emailValue, setEmailValue] = useState(email ?? '')
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailError, setEmailError] = useState('')

  // Notification toggles
  const [preRace, setPreRace] = useState(emailPreRace)
  const [postRace, setPostRace] = useState(emailPostRace)
  const [prefSaving, setPrefSaving] = useState(false)

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarUploading(true)
    setAvatarError('')
    try {
      // Phone photos are far over the upload limit until they're resized
      const form = new FormData()
      form.append('file', await compressImage(file, 800), 'avatar.jpg')
      const res = await fetch('/api/user/avatar', { method: 'POST', body: form })
      const json = await res.json()
      if (!json.success) { setAvatarError(json.error ?? 'Upload failed'); setAvatarUploading(false); return }
      setCurrentAvatar(json.avatarUrl)
    } catch {
      setAvatarError('That photo couldn\'t be uploaded. Try a JPG or PNG.')
    }
    setAvatarUploading(false)
  }

  async function saveEmail() {
    if (!emailValue.includes('@')) { setEmailError('Enter a valid email'); return }
    setEmailSaving(true)
    setEmailError('')
    const res = await fetch('/api/user/email', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailValue }),
    })
    const json = await res.json()
    if (!json.success) { setEmailError(json.error ?? 'Failed to save'); setEmailSaving(false); return }
    setEditingEmail(false)
    setEmailSaving(false)
  }

  async function togglePref(key: 'pre' | 'post', value: boolean) {
    if (prefSaving) return
    if (key === 'pre') setPreRace(value)
    else setPostRace(value)
    setPrefSaving(true)
    await fetch('/api/user/preferences', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailPreRace: key === 'pre' ? value : preRace, emailPostRace: key === 'post' ? value : postRace }),
    })
    setPrefSaving(false)
  }

  const hasEmail = !!email || !!emailValue

  return (
    <div className="flex flex-col gap-4">

      {/* Identity + photo upload */}
      <div className="rounded-3xl p-5 flex items-center gap-4" style={{ background: 'white', border: '1px solid #EBEBEB' }}>
        {/* Tappable avatar */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={avatarUploading}
          aria-label="Change profile photo"
          className="relative shrink-0 group"
        >
          {currentAvatar ? (
            <img src={currentAvatar} alt={name ?? ''} className="w-14 h-14 rounded-2xl object-cover" />
          ) : (
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-semibold text-lg"
              style={{ background: '#111' }}
            >
              {(name ?? username)[0]?.toUpperCase()}
            </div>
          )}
          {/* Camera overlay */}
          <div
            className="absolute inset-0 rounded-2xl flex items-center justify-center transition-opacity"
            style={{ background: 'rgba(0,0,0,0.45)', opacity: avatarUploading ? 1 : 0 }}
          >
            {avatarUploading
              ? <Loader2 size={16} color="white" className="animate-spin" />
              : <Camera size={16} color="white" />
            }
          </div>
          <div
            className="absolute inset-0 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity"
            style={{ background: 'rgba(0,0,0,0.4)' }}
          >
            <Camera size={16} color="white" />
          </div>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleAvatarChange}
        />

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-lg leading-tight truncate" style={{ color: '#111' }}>{name ?? username}</p>
          <p className="text-sm" style={{ color: '#666' }}>@{username}</p>
          {avatarError && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>{avatarError}</p>}
          {!avatarUploading && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="-mb-2 flex min-h-11 items-center text-sm font-medium"
              style={{ color: '#B33400' }}
            >
              Change photo
            </button>
          )}
        </div>
      </div>

      {/* Email */}
      <div className="rounded-3xl p-5" style={{ background: 'white', border: '1px solid #EBEBEB' }}>
        <p className="text-xs font-semibold mb-3" style={{ color: '#666' }}>Email</p>

        {editingEmail ? (
          <div className="flex flex-col gap-2">
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={emailValue}
              onChange={e => setEmailValue(e.target.value)}
              placeholder="you@example.com"
              autoFocus
              className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
              style={{ background: '#F5F5F5', border: '1px solid #EBEBEB', color: '#111' }}
            />
            {emailError && <p className="text-xs px-1" style={{ color: '#EF4444' }}>{emailError}</p>}
            <div className="flex gap-2 mt-1">
              <button
                onClick={() => { setEditingEmail(false); setEmailValue(email ?? ''); setEmailError('') }}
                className="flex-1 py-3 rounded-2xl text-sm font-medium"
                style={{ background: '#F5F5F5', color: '#666' }}
              >
                Cancel
              </button>
              <button
                onClick={saveEmail}
                disabled={emailSaving}
                className="flex-1 py-3 rounded-2xl text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: '#111' }}
              >
                {emailSaving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-sm" style={{ color: hasEmail ? '#111' : '#666' }}>
              {email || 'No email added'}
            </p>
            <button
              onClick={() => setEditingEmail(true)}
              aria-label="Change email"
              className="size-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: '#F5F5F5' }}
            >
              <Pencil size={16} color="#666" />
            </button>
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className="rounded-3xl overflow-hidden" style={{ background: 'white', border: '1px solid #EBEBEB' }}>
        <p className="text-xs font-semibold px-5 pt-5 pb-3" style={{ color: '#666' }}>
          Notifications
        </p>

        {[
          { key: 'pre' as const, label: 'Pre-race reminder', sub: '2 days before your race', value: preRace },
          { key: 'post' as const, label: 'Post-race follow-up', sub: 'Day after your event', value: postRace },
        ].map((item, i) => (
          <div key={item.key}>
            {i > 0 && <div style={{ height: 1, background: '#EBEBEB', marginLeft: 20 }} />}
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-sm font-medium" style={{ color: '#111' }}>{item.label}</p>
                <p className="text-xs mt-0.5" style={{ color: '#666' }}>{item.sub}</p>
              </div>
              <Switch size="lg" aria-label={item.label} isSelected={item.value} onChange={v => togglePref(item.key, v)} isDisabled={!hasEmail} className="min-h-11 shrink-0" />
            </div>
          </div>
        ))}

        {!hasEmail && (
          <p className="text-xs px-5 pb-4" style={{ color: '#666' }}>
            Add an email above to enable notifications.
          </p>
        )}
      </div>

      {/* Sign out */}
      <form action={logout}>
        <button
          type="submit"
          className="w-full py-4 rounded-2xl text-sm font-semibold text-white"
          style={{ background: '#111' }}
        >
          Sign out
        </button>
      </form>

      {/* Blog link */}
      <div className="text-center pb-2">
        <Link
          href="/blog"
          className="inline-flex min-h-11 items-center px-3 text-sm"
          style={{ color: '#666' }}
        >
          Race tips &amp; guides →
        </Link>
      </div>

    </div>
  )
}
