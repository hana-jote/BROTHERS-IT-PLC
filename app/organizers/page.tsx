import type { Metadata } from 'next'
import { OrganizerApplyForm } from '@/components/organizers/organizer-apply-form'

export const metadata: Metadata = {
  title: 'Sell tickets as an organizer · EventFlow',
  description: 'Apply to publish events, sell tickets, check in guests, and get paid on EventFlow.',
}

type OrganizersPageProps = {
  searchParams: Promise<{ applied?: string | string[] }>
}

const STEPS = [
  {
    title: 'Apply',
    body: 'Tell us your organization and create an organizer account.',
  },
  {
    title: 'Get approved',
    body: 'Our team reviews each application before you can publish events.',
  },
  {
    title: 'Publish events',
    body: 'Add events and ticket types with prices in birr. Sales open when you publish.',
  },
  {
    title: 'Check in and get paid',
    body: 'Scanner staff check guests in at the gate. Request payouts to your bank account once sales are in.',
  },
]

export default async function OrganizersPage({ searchParams }: OrganizersPageProps) {
  const { applied } = await searchParams
  const submitted = applied === '1'

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-10 md:flex-row md:items-start md:gap-12 md:py-16">
      <section aria-labelledby="organizers-heading" className="flex flex-1 flex-col gap-8">
        <div className="flex flex-col gap-3">
          <h1 id="organizers-heading" className="text-3xl font-semibold text-foreground text-balance">
            Sell tickets for your events on EventFlow
          </h1>
          <p className="text-base text-muted-foreground text-pretty">
            Publish your events, sell tickets, check guests in at the door, and get paid to your bank account.
          </p>
        </div>

        <ol className="flex flex-col gap-6">
          {STEPS.map((step) => (
            <li key={step.title} className="flex flex-col gap-1 border-l-2 border-border pl-4">
              <h2 className="text-base font-semibold text-foreground">{step.title}</h2>
              <p className="text-sm text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="apply-heading"
        className="flex w-full flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:p-8 md:max-w-md"
      >
        {submitted ? (
          <p role="status" className="rounded-lg border border-border bg-muted px-4 py-3 text-sm text-foreground">
            Application received. Your organizer account is pending review. We will let you know once it is approved.
          </p>
        ) : null}

        <div className="flex flex-col gap-2">
          <h2 id="apply-heading" className="text-xl font-semibold text-card-foreground">
            Apply as an organizer
          </h2>
          <p className="text-sm text-muted-foreground">Takes a few minutes. Approval is manual.</p>
        </div>

        <OrganizerApplyForm />
      </section>
    </main>
  )
}
