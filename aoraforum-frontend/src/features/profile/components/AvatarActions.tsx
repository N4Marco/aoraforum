import { Modal, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

export default function AvatarActions({
  open,
  canView,
  onClose,
  onView,
  onChoose
}: {
  open: boolean
  canView: boolean
  onClose: () => void
  onView: () => void
  onChoose: () => void
}) {
  return (
    <Modal
      visible={open}
      transparent
      statusBarTranslucent
      animationType='slide'
      onRequestClose={onClose}
    >
      <View className='flex-1 justify-end'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Đóng tùy chọn ảnh đại diện'
          onPress={onClose}
          className='absolute inset-0 bg-black/60'
        />
        <SafeAreaView
          edges={['bottom']}
          className='rounded-t-3xl border-t border-black-200 bg-black-100 px-6 pb-4'
        >
          <View className='mb-5 mt-3 h-1 w-10 self-center rounded-full bg-gray-100/40' />
          <Text
            accessibilityRole='header'
            className='mb-3 font-psemibold text-lg text-white'
          >
            Ảnh đại diện
          </Text>
          <Text className='mb-2 text-xs leading-5 text-gray-100'>
            Ảnh JPEG hoặc PNG, tối đa 5 MB và 4096 × 4096 pixel.
          </Text>
          <Pressable
            accessibilityRole='button'
            accessibilityState={{
              disabled: !canView
            }}
            disabled={!canView}
            onPress={onView}
            className={`min-h-16 flex-row items-center gap-4 border-b border-black-200 py-4 ${canView ? '' : 'opacity-40'}`}
          >
            <Ionicons name='eye-outline' size={25} color='#60A5FA' />
            <Text className='flex-1 font-pmedium text-white'>Xem ảnh</Text>
            <Ionicons name='chevron-forward' size={18} color='#74748A' />
          </Pressable>
          <Pressable
            accessibilityRole='button'
            onPress={onChoose}
            className='min-h-16 flex-row items-center gap-4 py-4'
          >
            <Ionicons name='images-outline' size={25} color='#FF9C01' />
            <Text className='flex-1 font-pmedium text-white'>Chọn ảnh</Text>
            <Ionicons name='chevron-forward' size={18} color='#74748A' />
          </Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  )
}
