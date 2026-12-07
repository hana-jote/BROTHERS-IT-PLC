import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { MyTicketsList } from '@/components/tickets/my-tickets-list'
import { SiteHeader } from '@/components/site-header'
import { SESSION_COOKIE_NAME } from '@/lib/session'
import { getMyTickets, groupTicketsByEvent } from '@/lib/tickets'

export const metadata: Metadata = {
  title: 'My tickets · EventFlow',
  description: 'Your event tickets and order references.',
}

export default async function MyTicketsPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!token) redirect('/sign-in?next=/tickets')

  const tickets = await getMyTickets(token)
  if (tickets === null) redirect('/sign-in?next=/tickets')

  const groups = groupTicketsByEvent(tickets)

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground text-balance">My tickets</h1>
          <p className="text-muted-foreground">Show a ticket number at the gate to get in.</p>
        </header>

        {groups.length > 0 ? (
          <MyTicketsList groups={groups} />
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-6">
            <p className="text-card-foreground">You have no tickets yet.</p>
            <Link href="/" className="font-medium text-primary hover:underline">
              Browse events
            </Link>
          </div>
        )}
      </main>
    </>
  )
}
