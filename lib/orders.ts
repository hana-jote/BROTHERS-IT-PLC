import { getEventById, type PublishedEvent, type TicketTier } from '@/lib/events'

export const MAX_TICKETS_PER_ORDER = 10

export type Order = {
  event: PublishedEvent
  tier: TicketTier
  quantity: number
  totalEtb: number
}

export async function parseOrderSelection(
  eventId: string,
  selection: { tier?: string; qty?: string },
): Promise<Order | null> {
  const event = await getEventById(eventId)
  const tier = event?.tickets.find((candidate) => candidate.id === selection.tier)
  const quantity = Number(selection.qty)

  if (!event || !tier || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_ORDER) {
    return null
  }

  return { event, tier, quantity, totalEtb: tier.priceEtb * quantity }
}
