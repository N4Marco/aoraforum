import { useState } from 'react'
import { Alert } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { accountApi } from '@/features/auth/api/accountApi'
import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { authTokenVault } from '@/features/auth/storage/authTokenVault'
import { useAuthStore } from '@/features/auth/model/authStore'
import useCountdown from '@/shared/hooks/useCountdown'

export default function useAccountRecovery() {
  const {
    mode,
    restoreUntil,
    email: recoveryEmail
  } = useLocalSearchParams<{
    mode?: string
    restoreUntil?: string
    email?: string
  }>()
  const router = useRouter()
  const status = useAuthStore((state) => state.status)
  const roles = useAuthStore((state) => state.user?.roles)
  const deletion = mode === 'delete' && status === 'authenticated'
  const deletionBlocked =
    deletion &&
    !!roles?.some((role) => role === 'ADMIN' || role === 'MODERATOR')
  const [email, setEmail] = useState(recoveryEmail ?? '')
  const [token, setToken] = useState<string | null>(null)
  const [otpExpiresAt, setOtpExpiresAt] = useState<string | null>(null)
  const otpDeadline = useCountdown(token ? otpExpiresAt : null)
  const recoveryDeadline =
    email.trim().toLowerCase() === recoveryEmail?.trim().toLowerCase()
      ? restoreUntil
      : null
  const restoration = useCountdown(recoveryDeadline)
  const [otp, setOtp] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const send = async () => {
    if (deletionBlocked || (!deletion && restoration.expired)) {
      return
    }
    if (!deletion && !email.trim()) {
      setError('Vui lòng nhập email tài khoản.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const response = deletion
        ? await accountApi.requestDeletion()
        : await accountApi.requestRestore(email.trim())
      setToken(response.transactionToken)
      setOtpExpiresAt(response.expiresAt)
      setOtp('')
      Alert.alert('Kiểm tra email', response.message)
    } catch (failure) {
      setError(getApiErrorMessage(failure))
    } finally {
      setBusy(false)
    }
  }
  const complete = async () => {
    if (deletionBlocked || (!deletion && restoration.expired)) {
      return
    }
    if (otpDeadline.expired) {
      setError('Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới.')
      return
    }
    if (!token || !/^\d{6}$/.test(otp)) {
      setError('Vui lòng nhập mã xác minh gồm 6 chữ số.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (deletion) {
        const result = await accountApi.confirmDeletion({
          transactionToken: token,
          otp
        })
        await useAuthStore.getState().clearLocalSession()
        Alert.alert(
          'Đã ghi nhận yêu cầu',
          `Có thể khôi phục đến ${new Date(result.restoreUntil).toLocaleString('vi-VN')}.`
        )
        setToken(null)
        setOtp('')
        setEmail(result.email)
        router.replace({
          pathname: '/account-recovery',
          params: { email: result.email, restoreUntil: result.restoreUntil }
        })
      } else {
        const installationId = await authTokenVault.getInstallationId()
        const data = await accountApi.restoreAccount({
          transactionToken: token,
          otp,
          installationId
        })
        if (await useAuthStore.getState().acceptSession(data)) {
          Alert.alert('Đã khôi phục tài khoản')
          router.replace('/profile')
        }
      }
    } catch (failure) {
      setError(getApiErrorMessage(failure))
    } finally {
      setBusy(false)
    }
  }
  return {
    router,
    deletion,
    deletionBlocked,
    email,
    setEmail,
    token,
    otpExpiresAt,
    otpExpired: otpDeadline.expired,
    recoveryDeadline,
    recoveryExpired: restoration.expired,
    setToken,
    otp,
    setOtp,
    busy,
    error,
    send,
    complete
  }
}
