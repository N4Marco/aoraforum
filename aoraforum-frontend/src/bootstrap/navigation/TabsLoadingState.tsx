import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function TabsLoadingState() {
  return (
    <SafeAreaView className='h-full bg-primary'>
      <View className='flex-1 px-4 pt-6'>
        <View className='mb-8 flex-row items-start justify-between'>
          <View className='mr-4 flex-1'>
            <View className='h-4 w-24 rounded-lg bg-black-200' />
            <View className='mt-3 h-8 w-40 rounded-xl bg-black-200' />
          </View>

          <View className='mt-1 h-10 w-10 rounded-xl bg-black-200' />
        </View>

        <View className='mb-6 h-14 rounded-2xl bg-black-200' />
        <View className='mb-4 h-24 rounded-2xl bg-black-200' />
        <View className='mb-4 h-24 rounded-2xl bg-black-200' />
        <View className='h-24 rounded-2xl bg-black-200' />
      </View>

      <View className='border-t border-black-200 bg-black-100 px-6 pb-6 pt-5'>
        <View className='flex-row justify-between'>
          {[0, 1, 2, 3, 4].map((item) => (
            <View key={item} className='items-center'>
              <View className='mb-2 h-6 w-6 rounded-full bg-black-200' />
              <View className='h-3 w-12 rounded-full bg-black-200' />
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  )
}
