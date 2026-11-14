import { useEffect, useState } from 'react'
import { useRouter } from 'expo-router'

import { authApi } from '@/features/auth/api/authApi'
import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { AuthFlowError } from '@/shared/api/AuthFlowError'
import { authTokenVault } from '@/features/auth/storage/authTokenVault'
import { runOAuthSignIn } from '@/features/auth/services/oauthFlow'
import { registerWithPasskey } from '@/features/auth/services/passkeyFlow'
import { EMAIL_PATTERN } from '@/features/auth/constants/auth'
import { useAuthStore } from '@/features/auth/model/authStore'
import type { OAuthProvider } from '@/features/auth/model/types'
import useCountdown from '@/shared/hooks/useCountdown'

export default function useSignUp() {
  const router = useRouter()
  const status = useAuthStore((state) => state.status)
  const acceptSession = useAuthStore((state) => state.acceptSession)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [transactionToken, setTransactionToken] = useState<string | null>(null)
  const [otpExpiresAt, setOtpExpiresAt] = useState<string | null>(null)
  const otpDeadline = useCountdown(otpExpiresAt)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/home')
    }
  }, [router, status])
  const validateIdentity = () => {
    if (username.trim().length < 3) {
      return 'Tên người dùng cần có ít nhất 3 ký tự.'
    }
    if (username.trim().length > 50) {
      return 'Tên người dùng không được vượt quá 50 ký tự.'
    }
    if (!EMAIL_PATTERN.test(email.trim()) || email.trim().length > 320) {
      return 'Email không đúng định dạng.'
    }
    return null
  }
  const validatePassword = () => {
    if (password.length < 8) {
      return 'Mật khẩu cần có ít nhất 8 ký tự.'
    }
    if (password !== confirmPassword) {
      return 'Mật khẩu nhập lại chưa khớp.'
    }
    return null
  }
  const startEmailRegistration = async () => {
    const validationError = validateIdentity() ?? validatePassword()
    if (validationError) {
      setError(validationError)
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const response = await authApi.startRegistration({
        username: username.trim(),
        email: email.trim(),
        password
      })
      setTransactionToken(response.transactionToken)
      setOtpExpiresAt(response.expiresAt)
      setPassword('')
      setConfirmPassword('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  const completeEmailRegistration = async () => {
    if (otpDeadline.expired) {
      setError('Mã xác minh đã hết hạn. Vui lòng đăng ký lại.')
      return
    }
    if (!transactionToken || !/^\d{6}$/.test(otp)) {
      setError('Mã xác minh gồm 6 chữ số.')
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const installationId = await authTokenVault.getInstallationId()
      const session = await authApi.completeRegistration({
        transactionToken,
        otp,
        installationId: installationId || undefined
      })
      if (!(await acceptSession(session))) {
        throw new AuthFlowError('Không thể hoàn tất đăng ký. Vui lòng thử lại.')
      }
      router.replace('/home')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  const resendRegistrationOtp = async () => {
    if (otpDeadline.expired) {
      setTransactionToken(null)
      setOtpExpiresAt(null)
      setOtp('')
      setError('Mã xác minh đã hết hạn. Nhập lại mật khẩu để đăng ký lại.')
      return
    }
    if (!transactionToken) {
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const response = await authApi.resendRegistrationOtp(transactionToken)
      setTransactionToken(response.transactionToken)
      setOtpExpiresAt(response.expiresAt)
      setOtp('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  const handleOAuth = async (provider: OAuthProvider) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const response = await runOAuthSignIn(provider)
      if (response.linkRequired) {
        throw new AuthFlowError(
          'Email này đã có tài khoản. Vui lòng đăng nhập để liên kết an toàn.'
        )
      }
      if (!response.session || !(await acceptSession(response.session))) {
        throw new AuthFlowError('Không thể hoàn tất đăng ký. Vui lòng thử lại.')
      }
      router.replace('/home')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  const handlePasskey = async () => {
    const validationError = validateIdentity()
    if (validationError) {
      setError(validationError)
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const session = await registerWithPasskey({
        username: username.trim(),
        email: email.trim()
      })
      if (!(await acceptSession(session))) {
        throw new AuthFlowError('Không thể hoàn tất đăng ký. Vui lòng thử lại.')
      }
      router.replace('/home')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  return {
    username,
    setUsername,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    otp,
    setOtp,
    transactionToken,
    otpExpiresAt,
    otpExpired: otpDeadline.expired,
    error,
    setError,
    isSubmitting,
    startEmailRegistration,
    completeEmailRegistration,
    resendRegistrationOtp,
    handleOAuth,
    handlePasskey
  }
}
