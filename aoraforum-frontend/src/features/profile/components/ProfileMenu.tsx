import { Animated, Modal, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import useProfileMenu from '@/features/profile/hooks/useProfileMenu'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'

export default function ProfileMenu({
  open,
  onClose
}: {
  open: boolean
  onClose: () => void
}) {
  const {
    progress,
    closing,
    panelWidth,
    status,
    user,
    close,
    options,
    confirmationProps
  } = useProfileMenu({ open, onClose })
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
          style={{
            opacity: progress
          }}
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
            <RefreshScrollView
              contentContainerStyle={{
                padding: 16
              }}
            >
              {options.map((option) => (
                <Pressable
                  key={option.label}
                  accessibilityRole='button'
                  disabled={status === 'signing-out'}
                  onPress={() => {
                    if (option.icon !== 'log-out-outline') close()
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
      <ConfirmationModal {...confirmationProps} />
    </Modal>
  )
}
