import type { SystemSettingsRequest } from '@/modules/administration/dto/SystemSettingsRequest'
import { apiClient } from './axios'
import type { SystemSettingsResponse } from '@/modules/administration/dto/SystemSettingsResponse'

export const systemSettingsApi = {
  async get() {
    return (
      await apiClient.get<SystemSettingsResponse>('/admin/system-settings')
    ).data
  },
  async update(value: SystemSettingsRequest) {
    return (
      await apiClient.put<SystemSettingsResponse>(
        '/admin/system-settings',
        value
      )
    ).data
  }
}
