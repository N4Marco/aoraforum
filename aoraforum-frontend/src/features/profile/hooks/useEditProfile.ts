import { useEffect, useRef, useState } from 'react'
import { Keyboard } from 'react-native'
import { useRouter } from 'expo-router'

import {
  getAuthSessionVersion,
  useAuthStore
} from '@/features/auth/model/authStore'
import { profileApi } from '@/features/profile/api/profileApi'
import type { UpdateProfileRequest } from '@/features/profile/dto/UpdateProfileRequest'
import useProfile from '@/features/profile/hooks/useProfile'
import {
  isProfileSessionCurrent,
  syncProfileUser
} from '@/features/profile/model/profileSession'
import { getApiErrorMessage } from '@/shared/api/errorMessage'
import useConfirmation from '@/shared/hooks/useConfirmation'

export default function useEditProfile() {
  const router = useRouter()
  const userId = useAuthStore((state) => state.user?.id)
  const { profile, loading, reload, error } = useProfile()
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const [draft, setDraft] = useState<UpdateProfileRequest | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const busy = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const initial: UpdateProfileRequest | null = profile
    ? {
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio ?? '',
        dateOfBirth: profile.dateOfBirth,
        gender: profile.gender
      }
    : null
  const form = draft ?? initial
  const dirty =
    draft !== null && JSON.stringify(draft) !== JSON.stringify(initial)

  const change = (patch: Partial<UpdateProfileRequest>) => {
    setMessage(null)
    if (form) setDraft({ ...form, ...patch })
  }
  const save = async () => {
    if (!form || !userId || busy.current) return
    if (!form.displayName.trim() || form.username.trim().length < 3) {
      setMessage('Vui lòng nhập tên hiển thị và tên người dùng từ 3 ký tự.')
      return
    }
    if (form.dateOfBirth) {
      const value = new Date(`${form.dateOfBirth}T00:00:00Z`)
      const now = new Date()
      const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
      ].join('-')
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth) ||
        Number.isNaN(value.valueOf()) ||
        value.toISOString().slice(0, 10) !== form.dateOfBirth ||
        form.dateOfBirth > today
      ) {
        setMessage(
          'Ngày sinh cần có dạng YYYY-MM-DD và không được ở tương lai.'
        )
        return
      }
    }
    const version = getAuthSessionVersion()
    busy.current = true
    setSaving(true)
    setMessage(null)
    try {
      const result = await profileApi.update(form)
      if (!mounted.current || !isProfileSessionCurrent(userId, version)) return
      syncProfileUser(result, version)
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
      if (mounted.current && isProfileSessionCurrent(userId, version))
        setMessage(getApiErrorMessage(failure))
    } finally {
      busy.current = false
      if (mounted.current) setSaving(false)
    }
  }
  const back = () => {
    if (busy.current) return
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
    dirty,
    change,
    save,
    back,
    confirmationProps
  }
}
