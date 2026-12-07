import { CreateEventBanner } from '@/components/create-event-banner'
import { EventsSection } from '@/components/events-section'
import { HeroSection } from '@/components/hero-section'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getFeaturedEvent, isEventCategorySlug, listPublishedEvents } from '@/lib/events'

type DiscoverPageProps = {
  searchParams: Promise<{ q?: string; category?: string }>
}

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const { q, category: rawCategory } = await searchParams
  const query = q?.trim() || undefined
  const category = isEventCategorySlug(rawCategory) ? rawCategory : undefined
  const [events, featuredEvent] = await Promise.all([
    listPublishedEvents({ query, category }),
    getFeaturedEvent(),
  ])

  return (
    <>
      <SiteHeader />
      <main>
        {featuredEvent && <HeroSection featuredEvent={featuredEvent} query={query} category={category} />}
        <EventsSection events={events} activeCategory={category} query={query} />
        <CreateEventBanner />
      </main>
      <SiteFooter />
    </>
  )
}
