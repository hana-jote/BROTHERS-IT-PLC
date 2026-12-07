import Link from 'next/link'
import { EVENT_CATEGORIES, type PublishedEvent } from '@/lib/events'

export function EventBreadcrumb({ event }: { event: PublishedEvent }) {
  const category = EVENT_CATEGORIES.find((candidate) => candidate.slug === event.category)

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <li>
          <Link href="/" className="transition-colors hover:text-foreground">
            Discover
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <Link href={`/?category=${event.category}`} className="transition-colors hover:text-foreground">
            {category?.label}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="text-foreground">
          {event.title}
        </li>
      </ol>
    </nav>
  )
}
