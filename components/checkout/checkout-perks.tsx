import { Check } from 'lucide-react'

const PERKS = ['Instant booking confirmation', 'Unique QR ticket for each guest', 'Tickets delivered to your email']

export function CheckoutPerks() {
  return (
    <section aria-labelledby="perks-heading" className="flex flex-col gap-3">
      <h2 id="perks-heading" className="font-semibold text-foreground">
        Good times are on the way.
      </h2>
      <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
        {PERKS.map((perk) => (
          <li key={perk} className="flex items-center gap-2">
            <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />
            {perk}
          </li>
        ))}
      </ul>
    </section>
  )
}
