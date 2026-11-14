import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

export default function ScreenHeader({ title }: { title: string }) {
  const router = useRouter()
  return (
    <View className='flex-row items-center gap-2 px-3 py-2'>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel='Quay lại'
        onPress={() => router.back()}
        className='h-12 w-12 items-center justify-center'
      >
        <Ionicons name='arrow-back' size={24} color='white' />
      </Pressable>
      <Text className='flex-1 font-psemibold text-lg text-white'>{title}</Text>
    </View>
  )
}
