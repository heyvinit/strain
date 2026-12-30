import { RiArrowRightUpLine, RiInstagramLine, RiLink, RiTiktokLine, RiTwitterXLine, RiYoutubeLine } from '@remixicon/react'
import { socialKind } from '@/lib/links'
import type { ProfileLink, SocialKind } from '@/lib/links'

export function StravaIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169" />
    </svg>
  )
}

const SOCIAL: Record<SocialKind, { name: string; Icon: React.ComponentType<{ className?: string }> }> = {
  instagram: { name: 'Instagram', Icon: RiInstagramLine },
  strava: { name: 'Strava', Icon: StravaIcon },
  youtube: { name: 'YouTube', Icon: RiYoutubeLine },
  x: { name: 'X', Icon: RiTwitterXLine },
  tiktok: { name: 'TikTok', Icon: RiTiktokLine },
}

/** Known networks become compact icons beside the name; everything else is a full-width link. */
export function SocialIcons({ links }: { links: ProfileLink[] }) {
  const socials = links.flatMap(link => {
    const kind = socialKind(link.url)
    return kind ? [{ link, ...SOCIAL[kind] }] : []
  })
  if (socials.length === 0) return null

  return (
    <ul className="flex flex-wrap gap-2">
      {socials.map(({ link, name, Icon }) => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="me noopener noreferrer" aria-label={name} title={name} className="grid size-11 place-items-center rounded-full bg-background-secondary-default text-text-primary outline-none transition-colors hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring">
            <Icon className="size-5" />
          </a>
        </li>
      ))}
    </ul>
  )
}

export function LinkButtons({ links }: { links: ProfileLink[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {links.map(link => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center gap-3 rounded-2xl border border-border-button-default bg-background-primary-default px-4 text-body-2-medium text-text-primary shadow-xs outline-none transition-colors hover:border-border-button-hover hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring">
            <RiLink className="size-5 shrink-0 text-text-secondary" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{link.label}</span>
            <RiArrowRightUpLine className="size-5 shrink-0 text-text-secondary" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  )
}
