import type { AnnouncementPageResponse } from '@/features/notification/dto/AnnouncementPageResponse'
import type { AnnouncementCancelRequest } from '@/features/notification/dto/AnnouncementCancelRequest'
import { apiClient, rawApiClient } from '@/shared/api/client'
import type {
  AnnouncementResponse,
  AnnouncementStatus
} from '@/features/notification/dto/AnnouncementResponse'
import type { AnnouncementRequest } from '@/features/notification/dto/AnnouncementRequest'

export const announcementApi = {
  async list(status: AnnouncementStatus | '', page: number) {
    return (
      await apiClient.get<AnnouncementPageResponse>('/admin/announcements', {
        params: { status, page }
      })
    ).data
  },
  async detail(id: string, admin = false) {
    const client = admin ? apiClient : rawApiClient
    return (
      await client.get<AnnouncementResponse>(
        `${admin ? '/admin' : ''}/announcements/${id}`
      )
    ).data
  },
  async maintenance() {
    return (
      await rawApiClient.get<AnnouncementResponse[]>(
        '/announcements/maintenance'
      )
    ).data
  },
  async save(id: string, request: AnnouncementRequest) {
    return (
      await apiClient.put<AnnouncementResponse>(
        `/admin/announcements/${id}`,
        request
      )
    ).data
  },
  async cancel(item: AnnouncementResponse, reason: string) {
    return (
      await apiClient.post<AnnouncementResponse>(
        `/admin/announcements/${item.id}/cancel`,
        {
          version: item.version,
          reason
        } satisfies AnnouncementCancelRequest
      )
    ).data
  }
}
