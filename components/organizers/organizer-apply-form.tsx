'use client'

import { useActionState } from 'react'
import { applyAsOrganizer, type OrganizerApplyState } from '@/app/organizers/actions'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const INITIAL_STATE: OrganizerApplyState = { error: null }
const LABEL_CLASS = 'text-sm font-medium text-card-foreground'
const INPUT_CLASS =
  'h-11 rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

export function OrganizerApplyForm() {
  const [state, formAction, isPending] = useActionState(applyAsOrganizer, INITIAL_STATE)
  const invalid = state.error ? true : undefined

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="organizer-organization-name" className={LABEL_CLASS}>
          Organization name
        </label>
        <input
          id="organizer-organization-name"
          name="organization_name"
          type="text"
          autoComplete="organization"
          required
          maxLength={160}
          aria-invalid={invalid}
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="organizer-first-name" className={LABEL_CLASS}>
            First name
          </label>
          <input
            id="organizer-first-name"
            name="first_name"
            type="text"
            autoComplete="given-name"
            required
            maxLength={150}
            aria-invalid={invalid}
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="organizer-last-name" className={LABEL_CLASS}>
            Last name
          </label>
          <input
            id="organizer-last-name"
            name="last_name"
            type="text"
            autoComplete="family-name"
            required
            maxLength={150}
            aria-invalid={invalid}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="organizer-email" className={LABEL_CLASS}>
          Work email
        </label>
        <input
          id="organizer-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@yourcompany.com"
          required
          aria-invalid={invalid}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="organizer-phone" className={LABEL_CLASS}>
          Phone <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input
          id="organizer-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          maxLength={32}
          aria-invalid={invalid}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="organizer-password" className={LABEL_CLASS}>
          Password
        </label>
        <input
          id="organizer-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-describedby="organizer-password-hint"
          aria-invalid={invalid}
          className={INPUT_CLASS}
        />
        <p id="organizer-password-hint" className="text-sm text-muted-foreground">
          Use at least 10 characters. Avoid common passwords and all numbers.
        </p>
      </div>

      {state.error ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className={cn(buttonVariants({ size: 'lg' }), 'w-full disabled:opacity-60')}
      >
        {isPending ? 'Submitting application...' : 'Apply as organizer'}
      </button>
    </form>
  )
}
