import { apiGetAllWithToken } from '@/lib/api'

export type TicketStatus = 'valid' | 'checked_in' | 'cancelled'

export type Ticket = {
  id: number
  ticket_number: string
  status: TicketStatus
  ticket_type_name: string
  booking_reference: string
  event_id: number
  event_title: string
  venue: string
  starts_at: string
  issued_at: string
}

export type TicketGroup = {
  eventId: number
  eventTitle: string
  venue: string
  startsAt: string
  tickets: Ticket[]
}

export async function getMyTickets(token: string): Promise<Ticket[] | null> {
  return apiGetAllWithToken<Ticket>('tickets/', token)
}

export function groupTicketsByEvent(tickets: Ticket[]): TicketGroup[] {
  const groups = new Map<number, TicketGroup>()

  for (const ticket of tickets) {
    const existing = groups.get(ticket.event_id)
    if (existing) {
      existing.tickets.push(ticket)
      continue
    }
    groups.set(ticket.event_id, {
      eventId: ticket.event_id,
      eventTitle: ticket.event_title,
      venue: ticket.venue,
      startsAt: ticket.starts_at,
      tickets: [ticket],
    })
  }

  return [...groups.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}
