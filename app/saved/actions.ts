'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { saveEvent, unsaveEvent } from '@/lib/saved-events'
import { SESSION_COOKIE_NAME } from '@/lib/session'

export type SetEventSavedResult =
  | { ok: true; saved: boolean }
  | { ok: false; error: 'signed_out' | 'unavailable' }

export async function setEventSaved(eventId: number, saved: boolean): Promise<SetEventSavedResult> {
  if (!Number.isInteger(eventId) || eventId < 1) return { ok: false, error: 'unavailable' }

  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!token) return { ok: false, error: 'signed_out' }

  const response = saved ? await saveEvent(token, eventId) : await unsaveEvent(token, eventId)
  if (response.status === 401) return { ok: false, error: 'signed_out' }
  if (response.status < 200 || response.status >= 300) return { ok: false, error: 'unavailable' }

  revalidatePath('/saved')
  return { ok: true, saved }
}
