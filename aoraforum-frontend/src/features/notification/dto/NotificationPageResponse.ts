import type { NotificationResponse } from '@/features/notification/dto/NotificationResponse'

export interface NotificationPageResponse {
  items: NotificationResponse[]
  nextCursor: string | null
  unread: number
}
