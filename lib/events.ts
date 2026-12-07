import { apiGet, apiGetAll } from '@/lib/api'

export const EVENT_CATEGORIES = [
  { slug: null, label: 'All events' },
  { slug: 'concert', label: 'Concerts' },
  { slug: 'conference', label: 'Conferences' },
  { slug: 'workshop', label: 'Workshops' },
  { slug: 'sports', label: 'Sports' },
  { slug: 'other', label: 'Other' },
] as const

export type EventCategorySlug = Exclude<(typeof EVENT_CATEGORIES)[number]['slug'], null>

export type EventStatus = 'draft' | 'published' | 'cancelled'

export type Venue = {
  name: string
}

export type TicketTier = {
  id: string
  name: string
  description: string
  priceEtb: number
}

export type PublishedEvent = {
  id: string
  title: string
  status: EventStatus
  category: EventCategorySlug
  eyebrow: string
  startsAt: string
  endsAt: string
  venue: Venue
  image: {
    src: string
    alt: string
  }
  description: string[]
  startingPriceEtb: number | null
  tickets: TicketTier[]
}

// Shape of the Django API responses (apps/events/serializers.py, apps/events/models.py).
// Money arrives in santim (1 ETB = 100 santim).
type ApiEvent = {
  id: number
  title: string
  description: string
  category: EventCategorySlug
  venue: string
  starts_at: string
  ends_at: string
  image_url: string
  status: EventStatus
  min_price_minor: number | null
}

type ApiTicketType = {
  id: number
  name: string
  price_minor: number
  quantity_available: number
  sale_start: string
  sale_end: string
  max_per_purchase: number
}

export function isEventCategorySlug(value: string | undefined): value is EventCategorySlug {
  return EVENT_CATEGORIES.some((category) => category.slug === value)
}

function categoryLabel(category: EventCategorySlug): string {
  return EVENT_CATEGORIES.find((candidate) => candidate.slug === category)?.label ?? ''
}

// The API stores no image for every event; fall back to a bundled photo so cards keep their layout.
function fallbackImageSrc(category: EventCategorySlug): string {
  return category === 'concert' ? '/images/event-concert.png' : '/images/event-summit.png'
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}

function isOnSale(ticket: ApiTicketType, now: number): boolean {
  return ticket.quantity_available > 0 && Date.parse(ticket.sale_start) <= now && now < Date.parse(ticket.sale_end)
}

function toTicketTier(ticket: ApiTicketType): TicketTier {
  return {
    id: String(ticket.id),
    name: ticket.name,
    description: `Up to ${ticket.max_per_purchase} per order`,
    priceEtb: ticket.price_minor / 100,
  }
}

function toPublishedEvent(event: ApiEvent, tickets: TicketTier[]): PublishedEvent {
  return {
    id: String(event.id),
    title: event.title,
    status: event.status,
    category: event.category,
    eyebrow: categoryLabel(event.category),
    startsAt: event.starts_at,
    endsAt: event.ends_at,
    venue: { name: event.venue },
    image: {
      src: event.image_url || fallbackImageSrc(event.category),
      alt: event.title,
    },
    description: splitParagraphs(event.description),
    startingPriceEtb: event.min_price_minor === null ? null : event.min_price_minor / 100,
    tickets,
  }
}

export async function listPublishedEvents({
  query,
  category,
}: {
  query?: string
  category?: EventCategorySlug
}): Promise<PublishedEvent[]> {
  const events = await apiGetAll<ApiEvent>('events/', { search: query, category })
  return events.map((event) => toPublishedEvent(event, []))
}

export async function getFeaturedEvent(): Promise<PublishedEvent | null> {
  const [featured] = await listPublishedEvents({})
  return featured ?? null
}

export async function getEventById(id: string): Promise<PublishedEvent | null> {
  if (!/^\d+$/.test(id)) return null

  const event = await apiGet<ApiEvent>(`events/${id}/`)
  if (!event) return null

  const ticketTypes =
    event.status === 'published' ? await apiGetAll<ApiTicketType>(`events/${id}/ticket-types/`) : []
  const now = Date.now()
  const tickets = ticketTypes.filter((ticket) => isOnSale(ticket, now)).map(toTicketTier)

  return toPublishedEvent(event, tickets)
}
