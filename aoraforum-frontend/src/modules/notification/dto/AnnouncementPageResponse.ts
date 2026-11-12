import type { AnnouncementResponse } from '@/modules/notification/dto/AnnouncementResponse'

export interface AnnouncementPageResponse {
  items: AnnouncementResponse[]
  hasMore: boolean
}
