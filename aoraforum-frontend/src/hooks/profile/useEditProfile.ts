import { useState } from 'react'
import { Keyboard } from 'react-native'
import { useRouter } from 'expo-router'

import { getAuthErrorMessage } from '@/api/authApi'
import { profileApi } from '@/api/profileApi'
import useProfile, { syncProfileUser } from '@/hooks/profile/useProfile'
import type { ProfileUpdate } from '@/types/profile'
import useConfirmation from '@/hooks/useConfirmation'

export default function useEditProfile() {
  const router = useRouter()
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const { profile, loading, reload, error } = useProfile()
  const [draft, setForm] = useState<ProfileUpdate | null>(null)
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
  const [openedAt] = useState(() => Date.now())
  const change = (patch: Partial<ProfileUpdate>) => {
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
      setMessage(getAuthErrorMessage(failure))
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
  const usernameLocked =
    !!profile?.usernameChangedAt &&
    new Date(profile.usernameChangedAt).valueOf() + 30 * 86400000 > openedAt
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
    usernameLocked,
    confirmationProps
  }
}
