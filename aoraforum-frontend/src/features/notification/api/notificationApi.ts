import type { UnreadNotificationResponse } from '@/features/notification/dto/UnreadNotificationResponse'
import type { NotificationPreferenceResponse } from '@/features/notification/dto/NotificationPreferenceResponse'
import type { DeviceTokenRequest } from '@/features/notification/dto/DeviceTokenRequest'
import type { NotificationPreferenceRequest } from '@/features/notification/dto/NotificationPreferenceRequest'
import { apiClient } from '@/shared/api/client'
import type { NotificationResponse } from '@/features/notification/dto/NotificationResponse'
import type { NotificationPageResponse } from '@/features/notification/dto/NotificationPageResponse'

export const notificationApi = {
  async detail(id: string) {
    return (await apiClient.get<NotificationResponse>(`/notifications/${id}`))
      .data
  },
  async unread() {
    return (
      await apiClient.get<UnreadNotificationResponse>(
        '/notifications/unread-count'
      )
    ).data.count
  },
  async registerDevice(token: string) {
    await apiClient.post('/notifications/devices', {
      token
    } satisfies DeviceTokenRequest)
  },
  async disableDevice() {
    await apiClient.delete('/notifications/devices')
  },
  async preferences() {
    return (
      await apiClient.get<NotificationPreferenceResponse>(
        '/notifications/preferences'
      )
    ).data
  },
  async savePreferences(communityPush: boolean) {
    await apiClient.put('/notifications/preferences', {
      communityPush
    } satisfies NotificationPreferenceRequest)
  },
  async list(cursor: string | null): Promise<NotificationPageResponse> {
    return (
      await apiClient.get<NotificationPageResponse>('/notifications', {
        params: { cursor }
      })
    ).data
  },
  async read(id: string) {
    await apiClient.post(`/notifications/${id}/read`)
  },
  async readAll() {
    await apiClient.post('/notifications/read-all')
  }
}
