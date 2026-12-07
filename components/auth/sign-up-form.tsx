'use client'

import { useActionState } from 'react'
import { signUp, type SignUpState } from '@/app/sign-up/actions'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const INITIAL_STATE: SignUpState = { error: null }
const LABEL_CLASS = 'text-sm font-medium text-card-foreground'
const INPUT_CLASS =
  'h-11 rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

type SignUpFormProps = {
  nextPath: string
}

export function SignUpForm({ nextPath }: SignUpFormProps) {
  const [state, formAction, isPending] = useActionState(signUp, INITIAL_STATE)
  const invalid = state.error ? true : undefined

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="next" value={nextPath} />

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="sign-up-first-name" className={LABEL_CLASS}>
            First name
          </label>
          <input
            id="sign-up-first-name"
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
          <label htmlFor="sign-up-last-name" className={LABEL_CLASS}>
            Last name
          </label>
          <input
            id="sign-up-last-name"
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
        <label htmlFor="sign-up-email" className={LABEL_CLASS}>
          Email address
        </label>
        <input
          id="sign-up-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          aria-invalid={invalid}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="sign-up-phone" className={LABEL_CLASS}>
          Phone <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input
          id="sign-up-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          maxLength={32}
          aria-invalid={invalid}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="sign-up-password" className={LABEL_CLASS}>
          Password
        </label>
        <input
          id="sign-up-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-describedby="sign-up-password-hint"
          aria-invalid={invalid}
          className={INPUT_CLASS}
        />
        <p id="sign-up-password-hint" className="text-sm text-muted-foreground">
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
        {isPending ? 'Creating account...' : 'Create account'}
      </button>
    </form>
  )
}
