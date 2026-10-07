import { View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

const AuthLayout = () => {
  return (
    <>
      <SafeAreaProvider>
        <SafeAreaView className='bg-primary h-full'>
          <View className='flex-1 justify-center px-6'>
            <View className='h-8 w-28 rounded-xl bg-black-200' />
            <View className='mt-10 h-8 w-40 rounded-xl bg-black-200' />
            <View className='mt-3 h-5 w-56 rounded-lg bg-black-200' />
            <View className='mt-10 h-16 rounded-2xl bg-black-200' />
            <View className='mt-6 h-16 rounded-2xl bg-black-200' />
            <View className='mt-8 h-14 rounded-2xl bg-secondary' />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </>
  )
}

export default AuthLayout
