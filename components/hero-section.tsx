import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { EventSearchForm } from '@/components/event-search-form'
import { formatEventDay, formatVenueLine } from '@/lib/format-event'
import type { EventCategorySlug, PublishedEvent } from '@/lib/events'
import { cn } from '@/lib/utils'

type HeroSectionProps = {
  featuredEvent: PublishedEvent
  query?: string
  category?: EventCategorySlug
}

export function HeroSection({ featuredEvent, query, category }: HeroSectionProps) {
  return (
    <section aria-labelledby="hero-heading" className="bg-hero text-hero-foreground">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-12 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-xs font-semibold tracking-widest text-hero-foreground/70 uppercase">
              Make room for something memorable
            </p>
            <h1
              id="hero-heading"
              className="mt-4 text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl"
            >
              Your next great memory starts here.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-hero-foreground/80">
              Live music, new connections, and unforgettable nights. Find your kind of experience in
              Addis Ababa.
            </p>
            <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-hero-foreground/80">
              <span className="font-semibold text-hero-foreground">{formatEventDay(featuredEvent.startsAt)}</span>
              <span>{formatVenueLine(featuredEvent.venue)}</span>
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={`/events/${featuredEvent.id}`}
                className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5 text-base')}
              >
                Explore the festival
                <ArrowUpRight aria-hidden="true" />
              </Link>
              <span className="text-sm text-hero-foreground/80">{featuredEvent.title}</span>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image
              src={featuredEvent.image.src}
              alt={featuredEvent.image.alt}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
        <div className="mt-12">
          <EventSearchForm defaultQuery={query} category={category} />
        </div>
      </div>
    </section>
  )
}
