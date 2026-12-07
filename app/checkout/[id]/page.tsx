import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { CheckoutForm } from '@/components/checkout/checkout-form'
import { CheckoutPerks } from '@/components/checkout/checkout-perks'
import { CheckoutSteps } from '@/components/checkout/checkout-steps'
import { OrderSummary } from '@/components/checkout/order-summary'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { parseOrderSelection } from '@/lib/orders'
import { SESSION_COOKIE_NAME } from '@/lib/session'

type CheckoutPageProps = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tier?: string; qty?: string }>
}

export default async function CheckoutPage({ params, searchParams }: CheckoutPageProps) {
  const { id } = await params
  const order = await parseOrderSelection(id, await searchParams)

  if (!order) {
    redirect(`/events/${id}`)
  }

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value
  if (!token) {
    const returnTo = `/checkout/${id}?${new URLSearchParams({ tier: order.tier.id, qty: String(order.quantity) })}`
    redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`)
  }

  return (
    <>
      <SiteHeader />
      <main className="bg-background">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
          <Link
            href={`/events/${id}`}
            className="inline-flex w-fit items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to event
          </Link>

          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl">
                You’re one step from a great night.
              </h1>
              <p className="text-muted-foreground">Your next memory is almost booked.</p>
            </div>
            <CheckoutSteps currentStep={2} />
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <div className="flex flex-col gap-6">
              <p className="rounded-xl bg-accent px-5 py-4 text-sm font-medium text-primary">
                Demo checkout · No real payment will be taken.
              </p>
              <CheckoutForm eventId={order.event.id} tierId={order.tier.id} quantity={order.quantity} />
            </div>

            <aside className="flex flex-col gap-6 lg:sticky lg:top-6">
              <OrderSummary order={order} />
              <CheckoutPerks />
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
