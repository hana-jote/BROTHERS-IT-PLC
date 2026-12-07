import type { Venue } from '@/lib/events'

// Fixed time zone keeps server and browser renders identical (no hydration mismatch).
const EVENT_TIME_ZONE = 'Africa/Addis_Ababa'

const weekdayDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: EVENT_TIME_ZONE,
})

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: EVENT_TIME_ZONE,
})

const dayMonthYearFormatter = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: EVENT_TIME_ZONE,
})

const longDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: EVENT_TIME_ZONE,
})

const checkoutDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: EVENT_TIME_ZONE,
})

const birrFormatter = new Intl.NumberFormat('en-US')

export function formatEventSchedule(startsAt: string): string {
  const date = new Date(startsAt)
  return `${weekdayDateFormatter.format(date)} · ${timeFormatter.format(date)}`
}

export function formatEventDay(startsAt: string): string {
  return dayMonthYearFormatter.format(new Date(startsAt)).toUpperCase()
}

export function formatLongDate(startsAt: string): string {
  return longDateFormatter.format(new Date(startsAt))
}

export function formatTime(instant: string): string {
  return timeFormatter.format(new Date(instant))
}

export function formatTimeRange(startsAt: string, endsAt: string): string {
  return `${formatTime(startsAt)} – ${formatTime(endsAt)} EAT`
}

export function formatCheckoutSchedule(startsAt: string): string {
  return `${checkoutDateFormatter.format(new Date(startsAt))} · ${formatTime(startsAt)} EAT`
}

export function formatVenueLine(venue: Venue): string {
  return venue.name
}

// lib/events.ts converts the API's santim amounts to birr before they reach this formatter.
export function formatEtb(amount: number): string {
  return `${birrFormatter.format(amount)} ETB`
}
