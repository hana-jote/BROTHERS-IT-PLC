import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const primaryNavigation = [
  { href: '/', label: 'Discover', current: true },
  { href: '/tickets', label: 'My tickets', current: false },
  { href: '/saved', label: 'Saved events', current: false },
]

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-xl font-bold tracking-tight text-foreground">
            eventflow
          </Link>
          <nav aria-label="Primary" className="hidden md:block">
            <ul className="flex items-center gap-6 text-sm font-medium">
              {primaryNavigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item.current ? 'page' : undefined}
                    className={cn(
                      'transition-colors hover:text-foreground',
                      item.current ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex items-center gap-3 sm:gap-6">
          <Link
            href="/organizers"
            className="hidden items-center gap-1 text-sm font-medium text-foreground hover:text-primary lg:inline-flex"
          >
            For organizers
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
          <Link href="/sign-in" className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }))}>
            Sign in
          </Link>
        </div>
      </div>
    </header>
  )
}
