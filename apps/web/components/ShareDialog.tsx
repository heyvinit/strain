'use client'

import { RiQrCodeLine, RiShare2Line } from '@remixicon/react'
import { Button } from '@/components/base/buttons/button'
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTrigger } from '@/components/base/modal/modal'
import CopyButton, { copyText } from './CopyButton'

/** Copy link, native share and QR code in one place. */
export default function ShareDialog({ username, qrSvg, iconOnly = false, className }: {
  username: string
  qrSvg: string
  iconOnly?: boolean
  className?: string
}) {
  const url = `https://myrace.fyi/${username}`

  async function share() {
    if (!navigator.share) return copyText(url, 'Link copied')
    // Rejects when the person closes the share sheet, which needs no message.
    await navigator.share({ title: `${username} on myrace.fyi`, url }).catch(() => {})
  }

  return (
    <ModalTrigger>
      <Button variant="secondary" iconOnly={iconOnly} aria-label="Share this page" leadingIcon={iconOnly ? RiShare2Line : RiQrCodeLine} className={className}>
        {iconOnly ? null : 'Share'}
      </Button>
      <Modal size="sm">
        <ModalHeader title="Share this page" description="At an expo or start line, let people scan it." />
        <ModalBody>
          <div className="mx-auto my-3 size-56 rounded-2xl border border-separator-border bg-white p-4 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <p className="text-center text-body-medium text-text-primary">myrace.fyi/{username}</p>
        </ModalBody>
        <ModalFooter>
          <CopyButton text={url} label="Copy link" message="Link copied" className="h-11 sm:flex-1" />
          <Button leadingIcon={RiShare2Line} onClick={share} className="h-11 sm:flex-1">Share</Button>
        </ModalFooter>
      </Modal>
    </ModalTrigger>
  )
}
