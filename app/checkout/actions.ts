'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { apiWithToken, firstValidationMessage, type ApiResponse } from '@/lib/api'
import { MAX_TICKETS_PER_ORDER } from '@/lib/orders'
import { SESSION_COOKIE_NAME } from '@/lib/session'

export type PlaceBookingState = { error: string | null }

type CreatedRecord = { id: number }

export async function placeBookingAction(
  _previousState: PlaceBookingState,
  formData: FormData,
): Promise<PlaceBookingState> {
  const eventId = Number(formData.get('eventId'))
  const ticketTypeId = Number(formData.get('tierId'))
  const quantity = Number(formData.get('quantity'))

  if (
    !isPositiveInteger(eventId) ||
    !isPositiveInteger(ticketTypeId) ||
    !isPositiveInteger(quantity) ||
    quantity > MAX_TICKETS_PER_ORDER
  ) {
    return { error: 'Choose a ticket type and quantity before booking.' }
  }

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value
  if (!token) {
    return { error: 'Sign in to book tickets.' }
  }

  // The backend prices the order from stored ticket prices and checks inventory inside a transaction.
  const booking = await apiWithToken('POST', 'bookings/', token, {
    event_id: eventId,
    items: [{ ticket_type_id: ticketTypeId, quantity }],
  })
  if (booking.status >= 400) {
    return { error: describeFailure(booking) }
  }
  const bookingId = (booking.body as CreatedRecord).id

  const payment = await apiWithToken('POST', `bookings/${bookingId}/payments/`, token)
  if (payment.status >= 400) {
    return { error: describeFailure(payment) }
  }
  const paymentId = (payment.body as CreatedRecord).id

  const simulated = await apiWithToken('POST', `payments/${paymentId}/simulate/`, token, { outcome: 'succeed' })
  if (simulated.status >= 400) {
    return { error: describeFailure(simulated) }
  }

  redirect(`/checkout/${eventId}/confirmation?${new URLSearchParams({ booking: String(bookingId) })}`)
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0
}

function describeFailure(response: ApiResponse): string {
  if (response.status === 401) return 'Your session has expired. Sign in again to book tickets.'
  if (response.status === 403) return 'Only attendee accounts can book tickets.'
  return firstValidationMessage(response.body) ?? 'We could not complete your booking. Please try again.'
}
