import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import ModerationQueue from '@/features/moderation/components/ModerationQueue'

export default function PostModerationHistoryScreen({ id }: { id: string }) {
  const router = useRouter()

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-row items-center gap-2 px-4 py-3'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại'
          onPress={() => router.back()}
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='arrow-back' size={25} color='white' />
        </Pressable>
        <Text className='flex-1 font-psemibold text-lg text-white'>
          Lịch sử xử lý báo cáo
        </Text>
      </View>
      <ModerationQueue kind='history' targetId={id} />
    </SafeAreaView>
  )
}
