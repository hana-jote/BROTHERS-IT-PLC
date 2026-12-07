import type { Metadata } from 'next'
import Link from 'next/link'
import { SignInForm } from '@/components/auth/sign-in-form'

export const metadata: Metadata = {
  title: 'Sign in · EventFlow',
  description: 'Sign in to EventFlow to see your tickets and saved events.',
}

type SignInPageProps = {
  searchParams: Promise<{ next?: string | string[] }>
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { next } = await searchParams
  const nextPath = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/'

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <section
        aria-labelledby="sign-in-heading"
        className="flex flex-col gap-8 rounded-2xl border border-border bg-card p-6 sm:p-8"
      >
        <div className="flex flex-col gap-2">
          <h1 id="sign-in-heading" className="text-2xl font-semibold text-card-foreground text-balance">
            Sign in to EventFlow
          </h1>
          <p className="text-sm text-muted-foreground">Access your tickets and saved events.</p>
        </div>

        <SignInForm nextPath={nextPath} />

        <p className="text-sm text-muted-foreground">
          Not signed in yet?{' '}
          <Link href="/" className="font-medium text-primary underline-offset-4 hover:underline">
            Browse events
          </Link>
        </p>

        <p className="text-sm text-muted-foreground">
          New to EventFlow?{' '}
          <Link href="/sign-up" className="font-medium text-primary underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </section>
    </main>
  )
}
