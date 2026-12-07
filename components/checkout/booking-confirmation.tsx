import Link from 'next/link'
import { TicketQrCode } from '@/components/tickets/ticket-qr-code'
import { buttonVariants } from '@/components/ui/button'
import type { Booking } from '@/lib/bookings'
import { formatEtb } from '@/lib/format-event'
import type { Ticket } from '@/lib/tickets'
import { cn } from '@/lib/utils'

type BookingConfirmationProps = {
  booking: Booking
  tickets: Ticket[]
}

export function BookingConfirmation({ booking, tickets }: BookingConfirmationProps) {
  const isConfirmed = booking.status === 'confirmed'

  return (
    <section
      aria-labelledby="confirmation-heading"
      className="flex flex-col gap-8 rounded-2xl border border-border bg-card p-6 sm:p-8"
    >
      <div className="flex flex-col gap-2">
        <h1 id="confirmation-heading" className="text-3xl font-bold tracking-tight text-balance text-card-foreground">
          {isConfirmed ? 'Your booking is confirmed' : 'Your booking is pending'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {booking.event_title} · Reference{' '}
          <span className="font-mono font-semibold text-card-foreground">{booking.reference}</span>
        </p>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 className="text-lg font-semibold text-card-foreground">Order</h2>
        <ul className="flex flex-col gap-3 text-sm">
          {booking.items.map((item) => (
            <li key={item.ticket_type_name} className="flex justify-between gap-4">
              <span className="text-card-foreground">
                {item.quantity} × {item.ticket_type_name}
              </span>
              <span className="font-medium text-card-foreground">{formatEtb(item.line_total_minor / 100)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-4 border-t border-border pt-3 text-base font-semibold text-card-foreground">
          <span>Total</span>
          <span>{formatEtb(booking.total_minor / 100)}</span>
        </p>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 className="text-lg font-semibold text-card-foreground">Tickets</h2>
        {tickets.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3 text-sm"
              >
                <span className="text-card-foreground">{ticket.ticket_type_name}</span>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-card-foreground">{ticket.ticket_number}</span>
                  {ticket.status === 'valid' && <TicketQrCode ticketNumber={ticket.ticket_number} size={80} />}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Your tickets will appear in My tickets once the booking is confirmed.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/tickets" className={cn(buttonVariants({ size: 'lg' }), 'h-12 text-base')}>
          View my tickets
        </Link>
        <Link
          href="/"
          className="inline-flex h-12 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Browse more events
        </Link>
      </div>
    </section>
  )
}
