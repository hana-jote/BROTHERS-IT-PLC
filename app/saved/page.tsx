import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { SavedEventsList } from '@/components/saved/saved-events-list'
import { SiteHeader } from '@/components/site-header'
import { getSavedEvents } from '@/lib/saved-events'
import { SESSION_COOKIE_NAME } from '@/lib/session'

export const metadata: Metadata = {
  title: 'Saved events · EventFlow',
  description: 'Events you saved to come back to later.',
}

export default async function SavedEventsPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!token) redirect('/sign-in?next=/saved')

  const savedEvents = await getSavedEvents(token)
  if (savedEvents === null) redirect('/sign-in?next=/saved')

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground text-balance">Saved events</h1>
          <p className="text-muted-foreground">Events you want to come back to.</p>
        </header>

        {savedEvents.length > 0 ? (
          <SavedEventsList events={savedEvents} />
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-6">
            <p className="text-card-foreground">You have not saved any events yet.</p>
            <Link href="/" className="font-medium text-primary hover:underline">
              Browse events
            </Link>
          </div>
        )}
      </main>
    </>
  )
}
