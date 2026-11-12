import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export default function ReviewQueueEmpty() {
  return (
    <View className='items-center px-6 py-16'>
      <View className='mb-4 h-16 w-16 items-center justify-center rounded-full bg-black-100'>
        <Ionicons name='checkmark-done-outline' size={30} color='#FF9C01' />
      </View>
      <Text className='font-psemibold text-base text-white'>
        Không có bài chờ duyệt
      </Text>
      <Text className='mt-2 text-center text-sm leading-6 text-gray-100'>
        Các bài cần duyệt trong phạm vi của bạn sẽ xuất hiện tại đây.
      </Text>
    </View>
  )
}
