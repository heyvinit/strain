/* eslint-disable @next/next/no-img-element */
import { cx } from '@/utils/cx'

/** A race's logo on a white tile, so every organiser's artwork reads the same. */
export default function RaceLogo({ src, className }: { src?: string; className?: string }) {
  if (!src) return null
  return (
    <span className={cx('flex shrink-0 overflow-hidden rounded-xl bg-white p-1.5', className)}>
      <img src={src} alt="" className="size-full object-contain" />
    </span>
  )
}
