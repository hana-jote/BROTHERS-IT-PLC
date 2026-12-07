import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { CategoryFilter } from '@/components/category-filter'
import { EventCard } from '@/components/event-card'
import type { EventCategorySlug, PublishedEvent } from '@/lib/events'

type EventsSectionProps = {
  events: PublishedEvent[]
  activeCategory?: EventCategorySlug
  query?: string
}

export function EventsSection({ events, activeCategory, query }: EventsSectionProps) {
  return (
    <section id="events" aria-labelledby="events-heading" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="events-heading" className="text-3xl font-bold tracking-tight text-balance text-foreground">
            Find your next experience
          </h2>
          <p className="mt-2 text-muted-foreground">A little inspiration for your next day out.</p>
        </div>
        <Link
          href="/#events"
          className="inline-flex items-center gap-1 rounded-sm font-semibold text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          View all events
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-8">
        <CategoryFilter activeCategory={activeCategory} query={query} />
      </div>

      <div className="mt-8">
        {events.length > 0 ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <li key={event.id}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <p className="font-semibold text-foreground">No events match your search.</p>
            <p className="mt-1 text-sm text-muted-foreground">Try another keyword or category.</p>
          </div>
        )}
      </div>
    </section>
  )
}
