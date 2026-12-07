'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ErrorPageProps = {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-start justify-center gap-6 px-4 py-24 sm:px-6">
      <p className="text-sm font-semibold tracking-wide text-destructive uppercase">Something went wrong</p>
      <h1 className="text-4xl font-bold tracking-tight text-balance text-foreground">
        We couldn&apos;t load this page.
      </h1>
      <p className="text-lg text-muted-foreground">Try again, or head back to discover to pick another event.</p>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={reset}>
          Try again
        </Button>
        <Link href="/" className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }))}>
          Back to discover
        </Link>
      </div>
    </main>
  )
}
