import { apiClient } from './axios'
import type { NotificationPage } from '@/types/notification'

export const notificationApi = {
  async list(cursor: string | null): Promise<NotificationPage> {
    return (
      await apiClient.get<NotificationPage>('/notifications', {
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
