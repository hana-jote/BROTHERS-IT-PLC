import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { BookingConfirmation } from '@/components/checkout/booking-confirmation'
import { CheckoutSteps } from '@/components/checkout/checkout-steps'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getBooking } from '@/lib/bookings'
import { SESSION_COOKIE_NAME } from '@/lib/session'
import { getMyTickets } from '@/lib/tickets'

const NUMERIC_ID_PATTERN = /^\d+$/

type ConfirmationPageProps = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ booking?: string }>
}

export default async function ConfirmationPage({ params, searchParams }: ConfirmationPageProps) {
  const { id } = await params
  const { booking: bookingId } = await searchParams
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value

  if (!token) {
    const returnTo = `/checkout/${id}/confirmation?${new URLSearchParams(bookingId ? { booking: bookingId } : {})}`
    redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`)
  }
  if (!bookingId || !NUMERIC_ID_PATTERN.test(bookingId)) {
    notFound()
  }

  const [booking, tickets] = await Promise.all([getBooking(bookingId, token), getMyTickets(token)])
  if (!tickets) {
    redirect('/sign-in')
  }
  if (!booking) {
    notFound()
  }

  const bookingTickets = tickets.filter((ticket) => ticket.booking_reference === booking.reference)

  return (
    <>
      <SiteHeader />
      <main className="bg-background">
        <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10 sm:px-6 lg:py-16">
          <CheckoutSteps currentStep={3} />
          <BookingConfirmation booking={booking} tickets={bookingTickets} />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
