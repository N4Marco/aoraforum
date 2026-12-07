import { useEffect, useRef, useState } from 'react'
import { Alert } from 'react-native'
import * as ImagePicker from 'expo-image-picker'

import {
  getAuthSessionVersion,
  useAuthStore
} from '@/features/auth/model/authStore'
import { profileApi } from '@/features/profile/api/profileApi'
import {
  isProfileSessionCurrent,
  syncProfileUser
} from '@/features/profile/model/profileSession'
import { getApiErrorMessage } from '@/shared/api/errorMessage'

export default function useAvatarUpload(onUploaded: () => Promise<void>) {
  const userId = useAuthStore((state) => state.user?.id)
  const [operation, setOperation] = useState<{
    userId: string
    version: number
  } | null>(null)
  const choosing = useRef<typeof operation>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const uploading =
    operation !== null &&
    isProfileSessionCurrent(operation.userId, operation.version)

  const chooseAvatar = async () => {
    if (
      !userId ||
      (choosing.current &&
        isProfileSessionCurrent(
          choosing.current.userId,
          choosing.current.version
        ))
    )
      return
    const version = getAuthSessionVersion()
    const request = { userId, version }
    const current = () =>
      mounted.current &&
      request === choosing.current &&
      isProfileSessionCurrent(userId, version)
    choosing.current = request
    setOperation(request)
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9
      })
      if (result.canceled || !current()) return
      const image = result.assets[0]
      if (image.fileSize && image.fileSize > 5 * 1024 * 1024) {
        Alert.alert('Ảnh quá lớn', 'Ảnh đại diện không được vượt quá 5 MB.')
        return
      }
      const profile = await profileApi.uploadAvatar(image)
      if (!current()) return
      syncProfileUser(profile, version)
      await onUploaded()
    } catch (failure) {
      if (current())
        Alert.alert('Chưa thể cập nhật ảnh', getApiErrorMessage(failure))
    } finally {
      if (request === choosing.current) {
        choosing.current = null
        if (mounted.current) setOperation(null)
      }
    }
  }
  return { uploading, chooseAvatar }
}
