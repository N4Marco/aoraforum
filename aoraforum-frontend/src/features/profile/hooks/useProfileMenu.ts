import { useEffect, useState } from 'react'
import { Animated, Easing, useWindowDimensions } from 'react-native'
import { useRouter } from 'expo-router'

import { useAuthStore } from '@/features/auth/model/authStore'
import useConfirmation from '@/shared/hooks/useConfirmation'

export default function useProfileMenu({
  open,
  onClose
}: {
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const [progress] = useState(() => new Animated.Value(0))
  const [closing, setClosing] = useState(false)
  const { width } = useWindowDimensions()
  const panelWidth = Math.min(width * 0.88, 380)
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: 230,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    })
    animation.start(({ finished }) => {
      if (finished && !open) setClosing(false)
    })
    return () => animation.stop()
  }, [open, progress])
  const close = () => {
    setClosing(true)
    onClose()
  }
  const logout = async () => {
    try {
      await signOut()
      close()
      router.replace('/home')
    } catch {
      throw new Error('Vui lòng thử lại để hoàn tất đăng xuất.')
    }
  }
  const authenticated = status === 'authenticated'
  const options = authenticated
    ? [
        ...(user?.roles.includes('ADMIN')
          ? [
              {
                label: 'Cấu hình hệ thống',
                description: 'Giới hạn media, bài nổi bật và ngưỡng báo cáo',
                icon: 'settings-outline' as const,
                action: () => router.push('/admin-system-settings')
              }
            ]
          : []),
        {
          label: 'Chỉnh sửa hồ sơ',
          description: 'Thông tin cá nhân và tiểu sử',
          icon: 'create-outline' as const,
          action: () => router.push('/edit-profile')
        },
        {
          label: 'Bảo mật tài khoản',
          description: 'Mật khẩu, Google, passkey và phiên đăng nhập',
          icon: 'shield-checkmark-outline' as const,
          action: () => router.push('/security')
        },
        {
          label: 'Báo cáo và khiếu nại',
          description: 'Lịch sử xử lý và giải trình của bạn',
          icon: 'flag-outline' as const,
          action: () => router.push('/moderation-history')
        },
        {
          label: 'Đăng xuất',
          description: 'Kết thúc phiên trên thiết bị này',
          icon: 'log-out-outline' as const,
          action: () =>
            requestConfirmation({
              title: 'Đăng xuất?',
              message: 'Bạn có muốn đăng xuất trên thiết bị này?',
              confirmLabel: 'Đăng xuất',
              destructive: true,
              onConfirm: logout
            })
        }
      ]
    : [
        {
          label: 'Đăng nhập',
          description: 'Truy cập tài khoản của bạn',
          icon: 'log-in-outline' as const,
          action: () => router.push('/sign-in')
        },
        {
          label: 'Tạo tài khoản',
          description: 'Tham gia cộng đồng Aora Forum',
          icon: 'person-add-outline' as const,
          action: () => router.push('/sign-up')
        }
      ]
  return {
    progress,
    closing,
    panelWidth,
    status,
    user,
    close,
    options,
    confirmationProps
  }
}
