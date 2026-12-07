import { apiGetAllWithToken, apiWithToken, type ApiResponse } from '@/lib/api'

export type SavedEventStatus = 'draft' | 'published' | 'cancelled'

export type SavedEvent = {
  event_id: number
  title: string
  venue: string
  category: string
  starts_at: string
  status: SavedEventStatus
  saved_at: string
}

export async function getSavedEvents(token: string): Promise<SavedEvent[] | null> {
  return apiGetAllWithToken<SavedEvent>('saved-events/', token)
}

export async function saveEvent(token: string, eventId: number): Promise<ApiResponse> {
  return apiWithToken('POST', 'saved-events/', token, { event_id: eventId })
}

export async function unsaveEvent(token: string, eventId: number): Promise<ApiResponse> {
  return apiWithToken('DELETE', `saved-events/${eventId}/`, token)
}
