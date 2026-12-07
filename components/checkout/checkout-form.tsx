'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { placeBookingAction, type PlaceBookingState } from '@/app/checkout/actions'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type CheckoutFormProps = {
  eventId: string
  tierId: string
  quantity: number
}

const initialState: PlaceBookingState = { error: null }

export function CheckoutForm({ eventId, tierId, quantity }: CheckoutFormProps) {
  const [state, formAction] = useActionState(placeBookingAction, initialState)

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="tierId" value={tierId} />
      <input type="hidden" name="quantity" value={quantity} />

      <section
        aria-labelledby="account-heading"
        className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-6 sm:p-8"
      >
        <h2 id="account-heading" className="text-xl font-semibold text-card-foreground">
          1. Your account
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Tickets are booked under your signed-in EventFlow account and appear in My tickets.
        </p>
      </section>

      <section
        aria-labelledby="payment-heading"
        className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-6 sm:p-8"
      >
        <h2 id="payment-heading" className="text-xl font-semibold text-card-foreground">
          2. Payment
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          This demo simulates a successful payment. Your booking is confirmed and electronic tickets are issued right
          away. No card or money is needed.
        </p>
      </section>

      <label className="flex items-start gap-3 text-sm text-card-foreground">
        <input type="checkbox" name="acceptTerms" required className="mt-0.5 size-4 accent-primary" />
        <span>
          I agree to the{' '}
          <Link href="/terms" className="font-medium text-primary underline-offset-4 hover:underline">
            Terms of service
          </Link>{' '}
          and event refund policy.
        </span>
      </label>

      {state.error ? (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <SubmitBookingButton />
    </form>
  )
}

function SubmitBookingButton() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(buttonVariants({ size: 'lg' }), 'h-12 w-full text-base')}
    >
      {pending ? 'Booking your tickets...' : 'Complete booking'}
      <ArrowRight aria-hidden="true" />
    </button>
  )
}
