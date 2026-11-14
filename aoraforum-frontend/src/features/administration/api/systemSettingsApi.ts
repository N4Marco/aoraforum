import type { SystemSettingsRequest } from '@/features/administration/dto/SystemSettingsRequest'
import { apiClient } from '@/shared/api/client'
import type { SystemSettingsResponse } from '@/features/administration/dto/SystemSettingsResponse'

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
