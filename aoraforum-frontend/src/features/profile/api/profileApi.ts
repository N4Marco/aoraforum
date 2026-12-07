import { Platform } from 'react-native'
import type { ImagePickerAsset } from 'expo-image-picker'

import { apiClient } from '@/shared/api/client'
import { AuthFlowError } from '@/shared/api/AuthFlowError'
import type { ProfileResponse } from '@/features/profile/dto/ProfileResponse'
import type { PublicProfileResponse } from '@/features/profile/dto/PublicProfileResponse'
import type { UpdateProfileRequest } from '@/features/profile/dto/UpdateProfileRequest'

export const profileApi = {
  async me() {
    return (await apiClient.get<ProfileResponse>('/profiles/me')).data
  },
  async update(request: UpdateProfileRequest) {
    return (await apiClient.put<ProfileResponse>('/profiles/me', request)).data
  },
  async publicProfile(id: string) {
    return (
      await apiClient.get<PublicProfileResponse>(`/profiles/public/${id}`)
    ).data
  },
  async uploadAvatar(image: ImagePickerAsset) {
    const mime = image.mimeType ?? 'image/jpeg'
    if (!['image/jpeg', 'image/png'].includes(mime)) {
      throw new AuthFlowError('Vui lòng chọn ảnh JPEG hoặc PNG.')
    }
    const body = new FormData()
    if (Platform.OS === 'web') {
      if (!image.file) throw new AuthFlowError('Không đọc được ảnh đã chọn.')
      body.append('file', image.file, image.fileName ?? 'avatar')
    } else {
      body.append('file', {
        uri: image.uri,
        type: mime,
        name: mime === 'image/png' ? 'avatar.png' : 'avatar.jpg'
      } as unknown as Blob)
    }
    return (
      await apiClient.post<ProfileResponse>('/profiles/me/avatar', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60_000
      })
    ).data
  },
  async removeAvatar() {
    return (await apiClient.delete<ProfileResponse>('/profiles/me/avatar')).data
  }
}
