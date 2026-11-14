import { File } from 'expo-file-system'
import { fetch } from 'expo/fetch'

import type { PublicProfileResponse } from '@/features/profile/dto/PublicProfileResponse'
import type { MediaUploadResponse } from '@/shared/media/dto/MediaUploadResponse'
import type { AvatarUploadRequest } from '@/shared/media/dto/AvatarUploadRequest'
import type { ProfileResponse } from '@/features/profile/dto/ProfileResponse'
import type { UpdateProfileRequest } from '@/features/profile/dto/UpdateProfileRequest'
import { AuthFlowError } from '@/shared/api/AuthFlowError'
import { apiClient, rawApiClient } from '@/shared/api/client'

export const profileApi = {
  async publicProfile(id: string): Promise<PublicProfileResponse> {
    return (
      await rawApiClient.get<PublicProfileResponse>(`/profiles/public/${id}`)
    ).data
  },
  async me(): Promise<ProfileResponse> {
    return (await apiClient.get<ProfileResponse>('/profiles/me')).data
  },
  async update(request: UpdateProfileRequest): Promise<ProfileResponse> {
    return (await apiClient.put<ProfileResponse>('/profiles/me', request)).data
  },
  async uploadAvatar(uri: string, mime: string): Promise<ProfileResponse> {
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
    const { data: intent } = await apiClient.post<MediaUploadResponse>(
      '/profiles/me/avatar/start',
      {
        mime
      } satisfies AvatarUploadRequest
    )
    if (!intent.uploadUrl) {
      throw new AuthFlowError('Không nhận được liên kết tải ảnh.')
    }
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
      await apiClient.post<ProfileResponse>(
        `/profiles/me/avatar/${intent.id}/finalize`
      )
    ).data
  }
}
