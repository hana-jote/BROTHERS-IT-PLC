import Link from 'next/link'
import { EVENT_CATEGORIES, type EventCategorySlug } from '@/lib/events'
import { cn } from '@/lib/utils'

type CategoryFilterProps = {
  activeCategory?: EventCategorySlug
  query?: string
}

function buildDiscoverHref({ category, query }: { category?: EventCategorySlug; query?: string }) {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (category) params.set('category', category)
  const search = params.toString()
  return search ? `/?${search}#events` : '/#events'
}

export function CategoryFilter({ activeCategory, query }: CategoryFilterProps) {
  return (
    <nav aria-label="Event categories" className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
        {EVENT_CATEGORIES.map(({ slug, label }) => {
          const isActive = (slug ?? undefined) === activeCategory
          return (
            <li key={label}>
              <Link
                href={buildDiscoverHref({ category: slug ?? undefined, query })}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-flex rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                  isActive
                    ? 'border-hero bg-hero text-hero-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
