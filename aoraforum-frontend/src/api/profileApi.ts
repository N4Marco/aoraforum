import type { AppRole } from '@/types/auth'

import { apiClient } from './axios'

export interface Profile {
  id: string
  username: string
  displayName: string
  bio: string | null
  avatarUrl: string | null
  email: string | null
  dateOfBirth: string | null
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNDISCLOSED' | null
  usernameChangedAt: string | null
  roles: AppRole[]
  providers: string[]
  passkeyCount: number
}

export type ProfileUpdate = Pick<
  Profile,
  'username' | 'displayName' | 'bio' | 'dateOfBirth' | 'gender'
>

export const profileApi = {
  async me(): Promise<Profile> {
    return (await apiClient.get<Profile>('/profiles/me')).data
  },
  async update(request: ProfileUpdate): Promise<Profile> {
    return (await apiClient.put<Profile>('/profiles/me', request)).data
  },
  async uploadAvatar(uri: string, mime: string): Promise<Profile> {
    const { data: intent } = await apiClient.post<{
      id: string
      uploadUrl: string
    }>('/profiles/me/avatar/start', { mime })
    const local = await fetch(uri)
    const blob = await local.blob()
    const response = await fetch(intent.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': mime },
      body: blob
    })
    if (!response.ok)
      throw new Error('Không thể tải ảnh lên. Vui lòng thử lại.')
    return (
      await apiClient.post<Profile>(`/profiles/me/avatar/${intent.id}/finalize`)
    ).data
  },
  async removeAvatar(): Promise<Profile> {
    return (await apiClient.delete<Profile>('/profiles/me/avatar')).data
  }
}
