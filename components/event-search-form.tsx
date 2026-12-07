import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { EventCategorySlug } from '@/lib/events'

type EventSearchFormProps = {
  defaultQuery?: string
  category?: EventCategorySlug
}

const fieldLabelClassName = 'text-xs font-medium tracking-wide text-muted-foreground uppercase'

export function EventSearchForm({ defaultQuery, category }: EventSearchFormProps) {
  return (
    <form
      role="search"
      action="/"
      method="get"
      className="grid gap-5 rounded-2xl bg-card p-5 text-card-foreground shadow-lg md:grid-cols-[1fr_1fr_1fr_auto] md:items-end md:p-6"
    >
      {category && <input type="hidden" name="category" value={category} />}
      <div className="grid gap-1">
        <label htmlFor="event-search-query" className={fieldLabelClassName}>
          Looking for
        </label>
        <input
          id="event-search-query"
          name="q"
          type="search"
          defaultValue={defaultQuery}
          placeholder="Event, artist, or keyword"
          className="bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div className="grid gap-1">
        <span className={fieldLabelClassName}>Where</span>
        <span className="text-base text-foreground">Addis Ababa, Ethiopia</span>
      </div>
      <div className="grid gap-1">
        <span className={fieldLabelClassName}>When</span>
        <span className="text-base text-foreground">Any date</span>
      </div>
      <Button type="submit" size="lg" className="h-11 w-full px-5 text-base md:w-auto">
        Search events
        <ArrowRight aria-hidden="true" />
      </Button>
    </form>
  )
}
