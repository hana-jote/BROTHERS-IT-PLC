import Link from 'next/link'
import { TicketQrCode } from '@/components/tickets/ticket-qr-code'
import { formatEventSchedule } from '@/lib/format-event'
import type { TicketGroup, TicketStatus } from '@/lib/tickets'

const STATUS_LABELS: Record<TicketStatus, string> = {
  valid: 'Valid',
  checked_in: 'Checked in',
  cancelled: 'Cancelled',
}

export function MyTicketsList({ groups }: { groups: TicketGroup[] }) {
  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => (
        <section key={group.eventId} aria-labelledby={`event-${group.eventId}`} className="flex flex-col gap-4">
          <header className="flex flex-col gap-1">
            <h2 id={`event-${group.eventId}`} className="text-xl font-semibold text-foreground">
              <Link href={`/events/${group.eventId}`} className="hover:underline">
                {group.eventTitle}
              </Link>
            </h2>
            <p className="text-sm text-muted-foreground">
              {formatEventSchedule(group.startsAt)} · {group.venue}
            </p>
          </header>

          <ul className="flex flex-col gap-3">
            {group.tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-col gap-1">
                  <p className="font-medium text-card-foreground">{ticket.ticket_type_name}</p>
                  <p className="font-mono text-sm text-muted-foreground">{ticket.ticket_number}</p>
                </div>
                <div className="flex items-center gap-4">
                  {ticket.status === 'valid' && <TicketQrCode ticketNumber={ticket.ticket_number} />}
                  <div className="flex flex-col items-end gap-1 text-sm">
                    <span className="font-medium text-card-foreground">
                      {STATUS_LABELS[ticket.status] ?? ticket.status}
                    </span>
                    <span className="text-muted-foreground">Order {ticket.booking_reference}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
