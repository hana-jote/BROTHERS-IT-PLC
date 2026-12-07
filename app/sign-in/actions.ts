'use server'

import { redirect } from 'next/navigation'
import { apiPost } from '@/lib/api'
import { safeNextPath, setSessionCookie } from '@/lib/session'

export type SignInState = {
  error: string | null
}

function signInErrorMessage(status: number): string {
  if (status === 429) return 'Too many sign-in attempts. Wait a few minutes and try again.'
  if (status === 400 || status === 401) return 'Invalid email or password.'
  return 'Sign-in failed. Try again.'
}

export async function signIn(_previousState: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const requestedNext = String(formData.get('next') ?? '')
  const nextPath = safeNextPath(requestedNext)

  if (!email || !password) {
    return { error: 'Enter your email and password.' }
  }

  let result
  try {
    result = await apiPost('auth/login/', { email, password })
  } catch {
    return { error: 'We could not reach the EventFlow server. Try again shortly.' }
  }

  const token = (result.body as { token?: unknown } | null)?.token
  if (result.status !== 200 || typeof token !== 'string') {
    return { error: signInErrorMessage(result.status) }
  }

  const user = (result.body as { user?: { role?: unknown } } | null)?.user
  await setSessionCookie(token)

  if (user?.role === 'organizer' && (!requestedNext || nextPath === '/')) {
    redirect('/organizer/dashboard')
  }

  redirect(nextPath)
}
