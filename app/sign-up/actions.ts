'use server'

import { redirect } from 'next/navigation'
import { apiPost, firstValidationMessage, type ApiResponse } from '@/lib/api'
import { safeNextPath, setSessionCookie } from '@/lib/session'

export type SignUpState = {
  error: string | null
}

function signUpErrorMessage(result: ApiResponse): string {
  if (result.status === 429) return 'Too many sign-up attempts. Wait a few minutes and try again.'
  if (result.status === 400) return firstValidationMessage(result.body) ?? 'Check the details and try again.'
  return 'Sign-up failed. Try again.'
}

export async function signUp(_previousState: SignUpState, formData: FormData): Promise<SignUpState> {
  const firstName = String(formData.get('first_name') ?? '').trim()
  const lastName = String(formData.get('last_name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const phone = String(formData.get('phone') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const nextPath = safeNextPath(formData.get('next'))

  if (!firstName || !lastName || !email || !password) {
    return { error: 'Enter your name, email, and a password.' }
  }

  let result: ApiResponse
  try {
    result = await apiPost('auth/register/', {
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      password,
    })
  } catch {
    return { error: 'We could not reach the EventFlow server. Try again shortly.' }
  }

  const token = (result.body as { token?: unknown } | null)?.token
  if (result.status !== 201 || typeof token !== 'string') {
    return { error: signUpErrorMessage(result) }
  }

  await setSessionCookie(token)
  redirect(nextPath)
}
