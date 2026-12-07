import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function CreateEventBanner() {
  return (
    <section aria-labelledby="organizer-cta-heading" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="flex flex-col gap-6 rounded-2xl bg-primary/10 p-8 md:flex-row md:items-center md:justify-between md:p-10">
        <div>
          <h2 id="organizer-cta-heading" className="text-2xl font-bold tracking-tight text-foreground">
            Bring people together.
          </h2>
          <p className="mt-2 text-muted-foreground">
            Hosting something special? Give your event the audience it deserves.
          </p>
        </div>
        <Link href="/organizers/events/new" className={cn(buttonVariants({ size: 'lg' }), 'h-11 shrink-0 px-5 text-base')}>
          Create an event
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
