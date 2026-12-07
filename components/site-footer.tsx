import Link from 'next/link'

const footerLinks = [
  { href: '/help', label: 'Help center' },
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <Link href="/" className="text-lg font-bold tracking-tight text-foreground">
          eventflow
        </Link>
        <p className="text-sm text-muted-foreground">Good times start here.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p>© 2026 EventFlow</p>
        </div>
      </div>
    </footer>
  )
}
