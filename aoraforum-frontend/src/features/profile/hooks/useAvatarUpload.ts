import { useRef, useState } from 'react'
import { Alert } from 'react-native'
import * as ImagePicker from 'expo-image-picker'

import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { profileApi } from '@/features/profile/api/profileApi'
import { syncProfileUser } from '@/features/profile/hooks/useProfile'

export default function useAvatarUpload(onUploaded: () => Promise<void>) {
  const [uploading, setUploading] = useState(false)
  const choosingAvatar = useRef(false)
  const chooseAvatar = async () => {
    if (choosingAvatar.current) return
    choosingAvatar.current = true
    setUploading(true)
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9
      })
      if (result.canceled) return
      const image = result.assets[0]
      if (image.fileSize && image.fileSize > 5 * 1024 * 1024) {
        Alert.alert('Ảnh quá lớn', 'Ảnh đại diện không được vượt quá 5 MB.')
        return
      }
      const mime = image.mimeType ?? 'image/jpeg'
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
        Alert.alert('Ảnh chưa hợp lệ', 'Vui lòng chọn ảnh JPEG, PNG hoặc WebP.')
        return
      }
      syncProfileUser(await profileApi.uploadAvatar(image.uri, mime))
      await onUploaded()
    } catch (failure) {
      Alert.alert('Chưa thể cập nhật ảnh', getApiErrorMessage(failure))
    } finally {
      choosingAvatar.current = false
      setUploading(false)
    }
  }
  return {
    uploading,
    chooseAvatar
  }
}
