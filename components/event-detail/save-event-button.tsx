'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { setEventSaved } from '@/app/saved/actions'

type SaveEventButtonProps = {
  eventId: number
  initialSaved: boolean
  signedIn: boolean
}

const buttonClassName =
  'inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-card-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60'

export function SaveEventButton({ eventId, initialSaved, signedIn }: SaveEventButtonProps) {
  const router = useRouter()
  const [saved, setSaved] = useState(initialSaved)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  if (!signedIn) {
    return (
      <Link href={`/sign-in?next=/events/${eventId}`} className={buttonClassName}>
        Sign in to save
      </Link>
    )
  }

  function toggleSaved() {
    const nextSaved = !saved
    setErrorMessage(null)
    startTransition(async () => {
      const result = await setEventSaved(eventId, nextSaved)
      if (!result.ok) {
        setErrorMessage(
          result.error === 'signed_out'
            ? 'Your session has ended. Sign in again to save events.'
            : 'Could not update saved events. Try again.',
        )
        return
      }
      setSaved(result.saved)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button type="button" aria-pressed={saved} onClick={toggleSaved} disabled={isPending} className={buttonClassName}>
        Save event
      </button>
      {errorMessage ? (
        <p role="alert" className="text-sm text-foreground">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
