import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Page not found · eventflow',
  description: 'The page you are looking for does not exist or has moved.',
}

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="bg-background">
        <div className="mx-auto flex max-w-2xl flex-col items-start gap-6 px-4 py-24 sm:px-6">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Error 404</p>
          <h1 className="text-4xl font-bold tracking-tight text-balance text-foreground sm:text-5xl">
            This page isn&apos;t on the programme.
          </h1>
          <p className="text-lg text-muted-foreground">
            The link may be outdated, or the event may have been removed. Browse what is on this week instead.
          </p>
          <Link href="/" className={cn(buttonVariants({ size: 'lg' }))}>
            Back to discover
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
