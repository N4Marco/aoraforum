import { File } from 'expo-file-system'
import { fetch } from 'expo/fetch'

import type { Profile, ProfileUpdate } from '@/types/profile'
import { AuthFlowError } from './authApi'
import { apiClient } from './axios'

export const profileApi = {
  async me(): Promise<Profile> {
    return (await apiClient.get<Profile>('/profiles/me')).data
  },
  async update(request: ProfileUpdate): Promise<Profile> {
    return (await apiClient.put<Profile>('/profiles/me', request)).data
  },
  async uploadAvatar(uri: string, mime: string): Promise<Profile> {
    let bytes: ArrayBuffer
    try {
      const file = new File(uri)
      if (!file.exists || file.size === 0) {
        throw new AuthFlowError(
          'Không đọc được ảnh đã chọn. Vui lòng chọn lại ảnh.'
        )
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new AuthFlowError('Ảnh đại diện không được vượt quá 5 MB.')
      }
      bytes = await file.arrayBuffer()
    } catch (error) {
      if (error instanceof AuthFlowError) throw error
      throw new AuthFlowError(
        'Không đọc được ảnh đã chọn. Vui lòng chọn lại ảnh.'
      )
    }
    const { data: intent } = await apiClient.post<{
      id: string
      uploadUrl: string
    }>('/profiles/me/avatar/start', {
      mime
    })
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60_000)
    try {
      const response = await fetch(intent.uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': mime
        },
        body: bytes,
        signal: controller.signal
      })
      if (!response.ok) {
        throw new AuthFlowError(
          response.status === 403
            ? 'Liên kết tải ảnh bị từ chối hoặc đã hết hạn. Vui lòng chọn lại ảnh và thử lại.'
            : 'Không thể tải ảnh lên. Vui lòng thử lại.'
        )
      }
    } catch (error) {
      if (error instanceof AuthFlowError) throw error
      throw new AuthFlowError(
        'Không thể tải ảnh lên. Vui lòng kiểm tra kết nối mạng và thử lại.'
      )
    } finally {
      clearTimeout(timeout)
    }
    return (
      await apiClient.post<Profile>(`/profiles/me/avatar/${intent.id}/finalize`)
    ).data
  },
  async removeAvatar(): Promise<Profile> {
    return (await apiClient.delete<Profile>('/profiles/me/avatar')).data
  }
}
