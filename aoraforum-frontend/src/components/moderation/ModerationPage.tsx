import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import RefreshScrollView from '@/components/RefreshScrollView'

export default function ModerationPage({
  title,
  loading,
  error,
  onRefresh,
  children
}: {
  title: string
  loading?: boolean
  error?: string
  onRefresh?: () => Promise<void>
  children: ReactNode
}) {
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
          {title}
        </Text>
      </View>
      <RefreshScrollView
        onRefresh={onRefresh}
        refreshDisabled={loading}
        keyboardShouldPersistTaps='handled'
        keyboardDismissMode='on-drag'
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
      >
        <View
          className='w-full gap-4'
          style={{ maxWidth: 880, alignSelf: 'center' }}
        >
          {loading ? <ActivityIndicator color='#FF9C01' /> : null}
          {error ? (
            <Text accessibilityRole='alert' className='text-sm text-red-300'>
              {error}
            </Text>
          ) : null}
          {children}
        </View>
      </RefreshScrollView>
    </SafeAreaView>
  )
}
