import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export default function ProfileHeader({
  authenticated,
  role,
  menuOpen = false,
  onEdit,
  onMenu,
  onBack
}: {
  authenticated: boolean
  role: string
  menuOpen?: boolean
  onEdit?: () => void
  onMenu?: () => void
  onBack?: () => void
}) {
  return (
    <View className='mb-5 flex-row items-center gap-3'>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={
          onBack ? 'Quay lại' : authenticated ? 'Chỉnh sửa hồ sơ' : 'Đăng nhập'
        }
        onPress={onBack ?? onEdit}
        className='h-12 w-12 items-center justify-center'
      >
        <Ionicons
          name={onBack ? 'arrow-back' : 'pencil-outline'}
          size={25}
          color='#CDCDE0'
        />
      </Pressable>
      <View className='h-12 flex-1 items-center justify-center rounded-2xl border border-black-200 bg-black-100'>
        <View className='rounded-full border border-secondary px-3 py-1'>
          <Text className='font-psemibold text-xs text-secondary'>
            {authenticated ? role : 'GUEST'}
          </Text>
        </View>
      </View>
      {!onBack && onMenu ? (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Mở menu hồ sơ'
          accessibilityState={{
            expanded: menuOpen
          }}
          onPress={onMenu}
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='menu' size={28} color='#FF9C01' />
        </Pressable>
      ) : null}
    </View>
  )
}
