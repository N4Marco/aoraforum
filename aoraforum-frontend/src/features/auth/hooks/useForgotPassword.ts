import { useState } from 'react'
import { useRouter } from 'expo-router'

import { authApi } from '@/features/auth/api/authApi'
import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { EMAIL_PATTERN } from '@/features/auth/constants/auth'
import useCountdown from '@/shared/hooks/useCountdown'

export default function useForgotPassword() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [transactionToken, setTransactionToken] = useState<string | null>(null)
  const [otpExpiresAt, setOtpExpiresAt] = useState<string | null>(null)
  const otpDeadline = useCountdown(otpExpiresAt)
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const sendOtp = async () => {
    const normalizedEmail = email.trim()
    if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 320) {
      setError('Vui lòng nhập email hợp lệ.')
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const response = await authApi.forgotPassword({
        email: normalizedEmail
      })
      setTransactionToken(response.transactionToken)
      setOtpExpiresAt(response.expiresAt)
      setOtp('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  const resetPassword = async () => {
    if (otpDeadline.expired) {
      setError('Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới.')
      return
    }
    if (!transactionToken) {
      return
    }
    if (!/^\d{6}$/.test(otp)) {
      setError('Mã xác minh gồm 6 chữ số.')
      return
    }
    if (newPassword.length < 8) {
      setError('Mật khẩu cần có ít nhất 8 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu nhập lại chưa khớp.')
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      await authApi.resetPassword({
        transactionToken,
        otp,
        newPassword
      })
      setNewPassword('')
      setConfirmPassword('')
      setIsComplete(true)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }
  return {
    router,
    email,
    setEmail,
    transactionToken,
    otpExpiresAt,
    otpExpired: otpDeadline.expired,
    otp,
    setOtp,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    setError,
    isSubmitting,
    isComplete,
    sendOtp,
    resetPassword
  }
}
