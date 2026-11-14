import { useState } from 'react'
import { Keyboard } from 'react-native'
import { useRouter } from 'expo-router'

import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { profileApi } from '@/features/profile/api/profileApi'
import useProfile, {
  syncProfileUser
} from '@/features/profile/hooks/useProfile'
import type { UpdateProfileRequest } from '@/features/profile/dto/UpdateProfileRequest'
import useConfirmation from '@/shared/hooks/useConfirmation'

export default function useEditProfile() {
  const router = useRouter()
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const { profile, loading, reload, error } = useProfile()
  const [draft, setForm] = useState<UpdateProfileRequest | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const form =
    draft ??
    (profile
      ? {
          username: profile.username,
          displayName: profile.displayName,
          bio: profile.bio ?? '',
          dateOfBirth: profile.dateOfBirth,
          gender: profile.gender ?? 'UNDISCLOSED'
        }
      : null)
  const dirty = draft !== null
  const change = (patch: Partial<UpdateProfileRequest>) => {
    setMessage(null)
    setForm(
      form
        ? {
            ...form,
            ...patch
          }
        : null
    )
  }
  const save = async () => {
    if (!form) return
    if (!form.displayName.trim() || form.username.trim().length < 3) {
      setMessage('Vui lòng nhập tên hiển thị và tên người dùng từ 3 ký tự.')
      return
    }
    if (form.dateOfBirth) {
      const date = new Date(`${form.dateOfBirth}T00:00:00Z`)
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth) ||
        Number.isNaN(date.valueOf()) ||
        date.toISOString().slice(0, 10) !== form.dateOfBirth ||
        date > new Date()
      ) {
        setMessage(
          'Ngày sinh cần có dạng YYYY-MM-DD và không được ở tương lai.'
        )
        return
      }
    }
    setSaving(true)
    try {
      syncProfileUser(await profileApi.update(form))
      setForm(null)
      Keyboard.dismiss()
      requestConfirmation({
        title: 'Đã lưu hồ sơ',
        message: 'Thông tin của bạn đã được cập nhật.',
        confirmLabel: 'Đóng',
        hideCancel: true,
        onConfirm: () => router.back(),
        onCancel: () => router.back()
      })
    } catch (failure) {
      setMessage(getApiErrorMessage(failure))
    } finally {
      setSaving(false)
    }
  }
  const back = () => {
    if (!dirty) {
      router.back()
      return
    }
    requestConfirmation({
      title: 'Bỏ thay đổi?',
      message: 'Các thông tin chưa lưu sẽ bị bỏ.',
      cancelLabel: 'Tiếp tục sửa',
      confirmLabel: 'Bỏ thay đổi',
      destructive: true,
      onConfirm: () => router.back()
    })
  }
  return {
    profile,
    loading,
    reload,
    error,
    saving,
    message,
    form,
    change,
    save,
    back,
    confirmationProps
  }
}
