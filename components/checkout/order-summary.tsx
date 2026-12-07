import Image from 'next/image'
import { formatCheckoutSchedule, formatEtb, formatVenueLine } from '@/lib/format-event'
import type { Order } from '@/lib/orders'

export function OrderSummary({ order }: { order: Order }) {
  const { event, tier, quantity, totalEtb } = order

  return (
    <section
      aria-labelledby="order-summary-heading"
      className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6"
    >
      <h2 id="order-summary-heading" className="text-2xl font-bold tracking-tight text-card-foreground">
        Your night, sorted.
      </h2>

      <div className="relative aspect-[16/9] overflow-hidden rounded-xl">
        <Image src={event.image.src} alt={event.image.alt} fill sizes="380px" className="object-cover" />
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold text-card-foreground">{event.title}</p>
        <p className="text-sm text-card-foreground">{formatCheckoutSchedule(event.startsAt)}</p>
        <p className="text-sm text-muted-foreground">{formatVenueLine(event.venue)}</p>
      </div>

      <dl className="flex flex-col gap-3 border-t border-border pt-5 text-sm">
        <div className="flex flex-col gap-1">
          <dt className="font-medium text-card-foreground">{tier.name}</dt>
          <dd className="text-muted-foreground">
            {quantity} {quantity === 1 ? 'ticket' : 'tickets'} × {formatEtb(tier.priceEtb)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
          <dt className="text-base font-semibold text-card-foreground">Total</dt>
          <dd className="text-3xl font-bold tracking-tight text-card-foreground">{formatEtb(totalEtb)}</dd>
        </div>
      </dl>

      <p className="text-center text-xs text-muted-foreground">No real charge · All prices in Ethiopian birr</p>
    </section>
  )
}
