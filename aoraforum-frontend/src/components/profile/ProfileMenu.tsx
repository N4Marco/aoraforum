import { useEffect, useState } from 'react'
import {
  Alert,
  Animated,
  Easing,
  Modal,
  Pressable,
  Text,
  useWindowDimensions,
  View
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Ionicons } from '@expo/vector-icons'

import RefreshScrollView from '@/components/RefreshScrollView'
import { useAuthStore } from '@/store/authStore'

export default function ProfileMenu({
  open,
  onClose
}: {
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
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
      router.replace('/home')
    } catch {
      Alert.alert(
        'Chưa thể đăng xuất',
        'Vui lòng thử lại để hoàn tất đăng xuất.'
      )
    }
  }
  const authenticated = status === 'authenticated'
  const options = authenticated
    ? [
        {
          label: 'Chỉnh sửa hồ sơ',
          description: 'Ảnh đại diện và thông tin cá nhân',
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
          label: 'Đăng xuất',
          description: 'Kết thúc phiên trên thiết bị này',
          icon: 'log-out-outline' as const,
          action: () =>
            Alert.alert(
              'Đăng xuất',
              'Bạn có muốn đăng xuất trên thiết bị này?',
              [
                { text: 'Hủy', style: 'cancel' },
                {
                  text: 'Đăng xuất',
                  style: 'destructive',
                  onPress: () => void logout()
                }
              ]
            )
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
  return (
    <Modal
      visible={open || closing}
      transparent
      statusBarTranslucent
      animationType='none'
      onRequestClose={close}
    >
      <View className='flex-1'>
        <Animated.View
          className='absolute inset-0 bg-black/70'
          style={{ opacity: progress }}
        >
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Đóng menu hồ sơ'
            onPress={close}
            className='flex-1'
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          className='absolute bottom-0 right-0 top-0 border-l border-black-200 bg-primary'
          style={{
            width: panelWidth,
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [panelWidth, 0]
                })
              }
            ]
          }}
        >
          <SafeAreaView className='flex-1'>
            <View className='flex-row items-center justify-between px-6 py-5'>
              <View className='flex-1'>
                <Text className='font-pbold text-xl text-white'>Tài khoản</Text>
                <Text numberOfLines={1} className='mt-1 text-sm text-gray-100'>
                  {user?.username ?? 'Aora Forum'}
                </Text>
              </View>
              <Pressable
                accessibilityRole='button'
                accessibilityLabel='Đóng menu hồ sơ'
                onPress={close}
                className='h-12 w-12 items-center justify-center'
              >
                <Ionicons name='close' size={25} color='#CDCDE0' />
              </Pressable>
            </View>
            <RefreshScrollView contentContainerStyle={{ padding: 16 }}>
              {options.map((option) => (
                <Pressable
                  key={option.label}
                  accessibilityRole='button'
                  disabled={status === 'signing-out'}
                  onPress={() => {
                    close()
                    option.action()
                  }}
                  className='mb-3 flex-row items-center rounded-2xl bg-black-100 p-4 active:bg-black-200'
                >
                  <Ionicons
                    name={option.icon}
                    size={23}
                    color={
                      option.icon === 'log-out-outline' ? '#FCA5A5' : '#FF9C01'
                    }
                  />
                  <View className='mx-3 flex-1'>
                    <Text className='font-pmedium text-sm text-white'>
                      {option.label}
                    </Text>
                    <Text className='mt-1 text-xs leading-5 text-gray-100'>
                      {option.description}
                    </Text>
                  </View>
                  <Ionicons name='chevron-forward' size={16} color='#74748A' />
                </Pressable>
              ))}
            </RefreshScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  )
}
