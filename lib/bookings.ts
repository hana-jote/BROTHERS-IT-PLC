import { apiGetWithToken } from '@/lib/api'

export type BookingItem = {
  ticket_type_name: string
  quantity: number
  unit_price_minor: number
  line_total_minor: number
}

export type Booking = {
  id: number
  reference: string
  event_id: number
  event_title: string
  status: string
  total_minor: number
  currency: string
  confirmed_at: string | null
  created_at: string
  items: BookingItem[]
}

export function getBooking(bookingId: string, token: string): Promise<Booking | null> {
  return apiGetWithToken<Booking>(`bookings/${bookingId}/`, token)
}
