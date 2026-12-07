import type { Metadata } from 'next'
import Link from 'next/link'
import { SignUpForm } from '@/components/auth/sign-up-form'

export const metadata: Metadata = {
  title: 'Create account · EventFlow',
  description: 'Create an EventFlow account to buy tickets and keep your saved events.',
}

type SignUpPageProps = {
  searchParams: Promise<{ next?: string | string[] }>
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const { next } = await searchParams
  const nextPath = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/'

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12">
      <section
        aria-labelledby="sign-up-heading"
        className="flex flex-col gap-8 rounded-2xl border border-border bg-card p-6 sm:p-8"
      >
        <div className="flex flex-col gap-2">
          <h1 id="sign-up-heading" className="text-2xl font-semibold text-card-foreground text-balance">
            Create your EventFlow account
          </h1>
          <p className="text-sm text-muted-foreground">Buy tickets and keep your saved events in one place.</p>
        </div>

        <SignUpForm nextPath={nextPath} />

        <p className="text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  )
}
