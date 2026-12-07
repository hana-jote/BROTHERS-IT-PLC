import { ArrowUpRight } from 'lucide-react'
import type { PublishedEvent } from '@/lib/events'
import { formatLongDate, formatTimeRange } from '@/lib/format-event'

export function EventOverview({ event }: { event: PublishedEvent }) {
  const directionsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.venue.name)}`

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">{event.eyebrow}</p>
        <h1 className="text-4xl font-bold tracking-tight text-balance text-foreground sm:text-5xl">{event.title}</h1>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <section
          aria-labelledby="date-heading"
          className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-6"
        >
          <h2 id="date-heading" className="text-lg font-semibold text-card-foreground">
            {formatLongDate(event.startsAt)}
          </h2>
          <p className="text-sm text-card-foreground">{formatTimeRange(event.startsAt, event.endsAt)}</p>
        </section>

        <section
          aria-labelledby="venue-heading"
          className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-6"
        >
          <h2 id="venue-heading" className="text-lg font-semibold text-card-foreground">
            {event.venue.name}
          </h2>
          <a
            href={directionsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            View directions
            <ArrowUpRight aria-hidden="true" className="size-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </section>
      </div>

      {event.description.length > 0 && (
        <section aria-labelledby="about-heading" className="flex flex-col gap-4 border-t border-border pt-8">
          <h2 id="about-heading" className="text-2xl font-bold tracking-tight text-foreground">
            About this event
          </h2>
          {event.description.map((paragraph) => (
            <p key={paragraph} className="leading-relaxed text-muted-foreground">
              {paragraph}
            </p>
          ))}
        </section>
      )}
    </div>
  )
}
