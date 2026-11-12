import { View } from 'react-native'

export default function PostListSkeleton() {
  return (
    <View accessibilityLabel='Đang tải bài viết' className='gap-3 py-4'>
      <View className='h-24 rounded-2xl bg-black-200' />
      <View className='h-24 rounded-2xl bg-black-200' />
    </View>
  )
}
