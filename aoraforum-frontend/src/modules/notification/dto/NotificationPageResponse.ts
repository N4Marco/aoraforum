import type { NotificationResponse } from '@/modules/notification/dto/NotificationResponse'

export interface NotificationPageResponse {
  items: NotificationResponse[]
  nextCursor: string | null
  unread: number
}
