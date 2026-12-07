'use client'

import { useActionState } from 'react'
import { signIn, type SignInState } from '@/app/sign-in/actions'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const INITIAL_STATE: SignInState = { error: null }

type SignInFormProps = {
  nextPath: string
}

export function SignInForm({ nextPath }: SignInFormProps) {
  const [state, formAction, isPending] = useActionState(signIn, INITIAL_STATE)

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="next" value={nextPath} />

      <div className="flex flex-col gap-2">
        <label htmlFor="sign-in-email" className="text-sm font-medium text-card-foreground">
          Email address
        </label>
        <input
          id="sign-in-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          aria-invalid={state.error ? true : undefined}
          className="h-11 rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="sign-in-password" className="text-sm font-medium text-card-foreground">
          Password
        </label>
        <input
          id="sign-in-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={state.error ? true : undefined}
          className="h-11 rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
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
        {isPending ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  )
}
