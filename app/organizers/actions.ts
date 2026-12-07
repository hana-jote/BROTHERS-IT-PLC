'use server'

import { redirect } from 'next/navigation'
import { apiPost, firstValidationMessage, type ApiResponse } from '@/lib/api'
import { setSessionCookie } from '@/lib/session'

export type OrganizerApplyState = {
  error: string | null
}

function applicationErrorMessage(result: ApiResponse): string {
  if (result.status === 429) return 'Too many attempts. Wait a few minutes and try again.'
  if (result.status === 400) return firstValidationMessage(result.body) ?? 'Check the details and try again.'
  return 'Your application could not be submitted. Try again.'
}

export async function applyAsOrganizer(
  _previousState: OrganizerApplyState,
  formData: FormData,
): Promise<OrganizerApplyState> {
  const organizationName = String(formData.get('organization_name') ?? '').trim()
  const firstName = String(formData.get('first_name') ?? '').trim()
  const lastName = String(formData.get('last_name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const phone = String(formData.get('phone') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!organizationName || !firstName || !lastName || !email || !password) {
    return { error: 'Enter your organization, name, email, and a password.' }
  }

  let result: ApiResponse
  try {
    result = await apiPost('organizers/register/', {
      organization_name: organizationName,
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
    return { error: applicationErrorMessage(result) }
  }

  await setSessionCookie(token)
  redirect('/organizers?applied=1')
}
