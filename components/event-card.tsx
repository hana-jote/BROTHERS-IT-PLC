import Image from 'next/image'
import Link from 'next/link'
import type { PublishedEvent } from '@/lib/events'
import { formatEtb, formatEventSchedule, formatVenueLine } from '@/lib/format-event'

export function EventCard({ event }: { event: PublishedEvent }) {
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={event.image.src}
          alt={event.image.alt}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">{event.eyebrow}</p>
        <h3 className="mt-2 text-xl font-semibold text-balance text-card-foreground">
          <Link
            href={`/events/${event.id}`}
            className="outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {event.title}
          </Link>
        </h3>
        <p className="mt-3 text-sm font-medium text-card-foreground">{formatEventSchedule(event.startsAt)}</p>
        <p className="mt-1 text-sm text-muted-foreground">{formatVenueLine(event.venue)}</p>
        {event.startingPriceEtb !== null && (
          <p className="mt-auto pt-6 text-xl font-semibold text-card-foreground">
            From {formatEtb(event.startingPriceEtb)}
          </p>
        )}
      </div>
    </article>
  )
}
