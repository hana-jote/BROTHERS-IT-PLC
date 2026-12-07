import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { EventBreadcrumb } from '@/components/event-detail/event-breadcrumb'
import { EventOverview } from '@/components/event-detail/event-overview'
import { SaveEventButton } from '@/components/event-detail/save-event-button'
import { TicketSelector } from '@/components/event-detail/ticket-selector'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getEventById } from '@/lib/events'
import { getSavedEvents } from '@/lib/saved-events'
import { SESSION_COOKIE_NAME } from '@/lib/session'

type EventPageProps = {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { id } = await params
  const event = await getEventById(id)

  if (!event) {
    return { title: 'Event not found · eventflow' }
  }

  return { title: `${event.title} · eventflow`, description: event.description[0] ?? event.title }
}

export default async function EventPage({ params }: EventPageProps) {
  const { id } = await params
  const event = await getEventById(id)

  if (!event) {
    notFound()
  }

  const ticketsUnavailableMessage =
    event.status === 'cancelled' ? 'This event has been cancelled.' : 'Tickets are not available right now.'

  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  const savedEvents = token ? await getSavedEvents(token) : null
  const isSignedIn = savedEvents !== null
  const isSaved = savedEvents?.some((saved) => saved.event_id === Number(event.id)) ?? false

  return (
    <>
      <SiteHeader />
      <main className="bg-background">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
          <EventBreadcrumb event={event} />
          <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl sm:aspect-[21/8]">
            <Image
              src={event.image.src}
              alt={event.image.alt}
              fill
              priority
              sizes="(min-width: 1152px) 1152px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="mt-6 flex justify-end">
            <SaveEventButton eventId={Number(event.id)} initialSaved={isSaved} signedIn={isSignedIn} />
          </div>
          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <EventOverview event={event} />
            {event.tickets.length > 0 ? (
              <TicketSelector event={event} />
            ) : (
              <p
                role="status"
                className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground lg:sticky lg:top-6"
              >
                {ticketsUnavailableMessage}
              </p>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
