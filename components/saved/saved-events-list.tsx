import Link from 'next/link'
import { SaveEventButton } from '@/components/event-detail/save-event-button'
import type { SavedEvent } from '@/lib/saved-events'

const startsAtFormatter = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Addis_Ababa',
})

type SavedEventsListProps = {
  events: SavedEvent[]
}

export function SavedEventsList({ events }: SavedEventsListProps) {
  return (
    <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {events.map((event) => (
        <li key={event.event_id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <Link href={`/events/${event.event_id}`} className="text-lg font-semibold text-card-foreground hover:underline">
              {event.title}
            </Link>
            <p className="text-sm text-muted-foreground">
              {startsAtFormatter.format(new Date(event.starts_at))} · {event.venue}
            </p>
            {event.status === 'cancelled' ? (
              <p className="text-sm font-medium text-foreground">This event has been cancelled.</p>
            ) : null}
          </div>
          <SaveEventButton eventId={event.event_id} initialSaved signedIn />
        </li>
      ))}
    </ul>
  )
}
