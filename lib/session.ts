import { cookies } from 'next/headers'

export const SESSION_COOKIE_NAME = 'eventflow_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7

export function safeNextPath(value: FormDataEntryValue | null): string {
  if (typeof value !== 'string') return '/'
  return value.startsWith('/') && !value.startsWith('//') ? value : '/'
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}
