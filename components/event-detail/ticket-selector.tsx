'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import type { PublishedEvent } from '@/lib/events'
import { formatEtb } from '@/lib/format-event'
import { MAX_TICKETS_PER_ORDER } from '@/lib/orders'
import { cn } from '@/lib/utils'

const DEFAULT_QUANTITY = 2

export function TicketSelector({ event }: { event: PublishedEvent }) {
  const [tierId, setTierId] = useState(event.tickets[0].id)
  const [quantity, setQuantity] = useState(DEFAULT_QUANTITY)

  const selectedTier = event.tickets.find((tier) => tier.id === tierId) ?? event.tickets[0]
  const totalEtb = selectedTier.priceEtb * quantity
  const checkoutHref = `/checkout/${event.id}?${new URLSearchParams({
    tier: selectedTier.id,
    qty: String(quantity),
  })}`

  return (
    <section
      aria-labelledby="ticket-heading"
      className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="ticket-heading" className="text-2xl font-bold tracking-tight text-card-foreground">
          Make it a night out.
        </h2>
        <p className="text-sm text-muted-foreground">Choose your tickets</p>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Ticket type</legend>
        {event.tickets.map((tier) => {
          const isSelected = tier.id === selectedTier.id
          return (
            <label
              key={tier.id}
              className={cn(
                'flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-colors',
                isSelected ? 'border-primary bg-accent' : 'border-border hover:bg-muted',
              )}
            >
              <span className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-3 font-semibold text-card-foreground">
                  <input
                    type="radio"
                    name="ticket-tier"
                    value={tier.id}
                    checked={isSelected}
                    onChange={() => setTierId(tier.id)}
                    className="size-4 accent-primary"
                  />
                  {tier.name}
                </span>
                <span className="font-semibold text-card-foreground">{formatEtb(tier.priceEtb)}</span>
              </span>
              <span className="pl-7 text-sm text-muted-foreground">{tier.description}</span>
            </label>
          )
        })}
      </fieldset>

      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-card-foreground">Tickets</span>
        <div className="flex items-center gap-2 rounded-lg border border-border p-1">
          <button
            type="button"
            aria-label="Remove one ticket"
            disabled={quantity <= 1}
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            className="flex size-9 items-center justify-center rounded-md text-primary transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40"
          >
            <Minus aria-hidden="true" className="size-4" />
          </button>
          <output aria-label="Number of tickets" aria-live="polite" className="w-8 text-center font-semibold tabular-nums">
            {quantity}
          </output>
          <button
            type="button"
            aria-label="Add one ticket"
            disabled={quantity >= MAX_TICKETS_PER_ORDER}
            onClick={() => setQuantity((current) => Math.min(MAX_TICKETS_PER_ORDER, current + 1))}
            className="flex size-9 items-center justify-center rounded-md text-primary transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40"
          >
            <Plus aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <dl className="flex flex-col gap-3 border-t border-border pt-6 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">
            {quantity} × {selectedTier.name}
          </dt>
          <dd className="font-medium text-card-foreground">{formatEtb(totalEtb)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
          <dt className="text-base font-semibold text-card-foreground">Total</dt>
          <dd className="text-3xl font-bold tracking-tight text-card-foreground">{formatEtb(totalEtb)}</dd>
        </div>
      </dl>

      <div className="flex flex-col items-stretch gap-3">
        <Link href={checkoutHref} className={cn(buttonVariants({ size: 'lg' }), 'h-12 w-full text-base')}>
          Continue to checkout
          <ArrowRight aria-hidden="true" />
        </Link>
        <p className="text-center text-xs text-muted-foreground">Instant electronic tickets after confirmation</p>
      </div>
    </section>
  )
}
