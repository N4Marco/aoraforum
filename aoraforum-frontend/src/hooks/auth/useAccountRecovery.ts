import { useState } from 'react'
import { Alert } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { accountApi } from '@/api/accountApi'
import { getAuthErrorMessage } from '@/api/authApi'
import { authTokenVault } from '@/api/authTokenVault'
import { useAuthStore } from '@/store/authStore'

export default function useAccountRecovery() {
  const { mode } = useLocalSearchParams<{
    mode?: string
  }>()
  const router = useRouter()
  const status = useAuthStore((state) => state.status)
  const roles = useAuthStore((state) => state.user?.roles)
  const deletion = mode === 'delete' && status === 'authenticated'
  const deletionBlocked =
    deletion &&
    !!roles?.some((role) => role === 'ADMIN' || role === 'MODERATOR')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [otp, setOtp] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const send = async () => {
    if (deletionBlocked) {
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
      setOtp('')
      Alert.alert('Kiểm tra email', response.message)
    } catch (failure) {
      setError(getAuthErrorMessage(failure))
    } finally {
      setBusy(false)
    }
  }
  const complete = async () => {
    if (deletionBlocked) {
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
        await accountApi.confirmDeletion({
          transactionToken: token,
          otp
        })
        await useAuthStore.getState().clearLocalSession()
        Alert.alert(
          'Đã ghi nhận yêu cầu',
          'Bạn có 30 ngày để khôi phục trước khi tài khoản được xóa.'
        )
        router.replace('/sign-in')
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
      setError(getAuthErrorMessage(failure))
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
    setToken,
    otp,
    setOtp,
    busy,
    error,
    send,
    complete
  }
}
