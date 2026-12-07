import { redirect } from 'next/navigation'

type EventsIndexProps = {
  searchParams: Promise<{ q?: string; category?: string }>
}

export default async function EventsIndexPage({ searchParams }: EventsIndexProps) {
  const { q, category } = await searchParams
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (category) params.set('category', category)
  const search = params.toString()
  redirect(search ? `/?${search}#events` : '/#events')
}
