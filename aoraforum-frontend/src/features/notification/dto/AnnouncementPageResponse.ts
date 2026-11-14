import type { AnnouncementResponse } from '@/features/notification/dto/AnnouncementResponse'

export interface AnnouncementPageResponse {
  items: AnnouncementResponse[]
  hasMore: boolean
}
