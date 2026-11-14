import { useState } from 'react'
import { Alert } from 'react-native'
import { useRouter } from 'expo-router'

import { authApi } from '@/features/auth/api/authApi'
import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { linkOAuthToCurrentAccount } from '@/features/auth/services/oauthFlow'
import { addPasskeyToCurrentAccount } from '@/features/auth/services/passkeyFlow'
import useAccountSessions from '@/features/auth/hooks/useAccountSessions'
import useProfile from '@/features/profile/hooks/useProfile'
import { useAuthStore } from '@/features/auth/model/authStore'
import type { OAuthProvider } from '@/features/auth/model/types'

export default function useAccountSecurity() {
  const router = useRouter()
  const accountSessions = useAccountSessions()
  const { profile, reload: reloadProfile } = useProfile()
  const clearLocalSession = useAuthStore((state) => state.clearLocalSession)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const changePassword = async () => {
    if (newPassword.length < 8) {
      setError('Mật khẩu mới cần có ít nhất 8 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu nhập lại chưa khớp.')
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      await authApi.changePassword({
        currentPassword: currentPassword || undefined,
        newPassword
      })
      await clearLocalSession()
      Alert.alert(
        'Đã cập nhật mật khẩu',
        'Các phiên đăng nhập đã được kết thúc. Vui lòng đăng nhập lại.'
      )
      router.replace('/sign-in')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  const addPasskey = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      await addPasskeyToCurrentAccount()
      await reloadProfile()
      Alert.alert(
        'Đã thêm passkey',
        'Bạn có thể dùng passkey ở lần đăng nhập sau.'
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  const linkOAuth = async (provider: OAuthProvider) => {
    setIsSubmitting(true)
    setError(null)
    try {
      await linkOAuthToCurrentAccount(provider)
      await reloadProfile()
      Alert.alert(
        'Đã liên kết tài khoản',
        'Bạn có thể đăng nhập bằng Google ở lần sau.'
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  const logoutEverywhere = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      await authApi.logoutAll()
      await clearLocalSession()
      router.replace('/sign-in')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  return {
    router,
    accountSessions,
    profile,
    reloadProfile,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    isSubmitting,
    changePassword,
    addPasskey,
    linkOAuth,
    logoutEverywhere
  }
}
