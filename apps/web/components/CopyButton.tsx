'use client'

import { useState } from 'react'
import { RiCheckLine, RiFileCopyLine } from '@remixicon/react'
import { Button } from '@/components/base/buttons/button'
import { toast } from '@/components/base/toast/toast'

export async function copyText(text: string, message: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(message)
    return true
  } catch {
    toast.error('Copying was blocked by your browser', { description: text, duration: 8000 })
    return false
  }
}

export default function CopyButton({ text, label, message, iconOnly = false, variant = 'secondary', className }: {
  text: string
  label: string
  message: string
  iconOnly?: boolean
  variant?: 'primary' | 'secondary'
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    if (!(await copyText(text, message))) return
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <Button variant={variant} iconOnly={iconOnly} aria-label={label} leadingIcon={copied ? RiCheckLine : RiFileCopyLine} onClick={copy} className={className}>
      {iconOnly ? null : copied ? 'Copied' : label}
    </Button>
  )
}
