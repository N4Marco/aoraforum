import type { PropsWithChildren } from 'react'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import RefreshScrollView from '@/components/RefreshScrollView'

interface BlankPageProps extends PropsWithChildren {
  title: string
  description: string
  actionLabel?: string
  actionDisabled?: boolean
  onAction?: () => void
}

const BlankPage = ({
  title,
  description,
  actionLabel,
  actionDisabled = false,
  onAction,
  children
}: BlankPageProps) => (
  <SafeAreaView className='flex-1 bg-primary'>
    <RefreshScrollView
      contentContainerStyle={{
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
        paddingVertical: 24
      }}
    >
      <View className='w-full max-w-xl rounded-3xl border border-black-200 bg-black-100 px-6 py-8'>
        <View className='mb-6 h-12 w-12 items-center justify-center rounded-2xl bg-secondary'>
          <Text className='font-pbold text-xl text-primary'>A</Text>
        </View>

        <Text
          accessibilityRole='header'
          className='font-pbold text-2xl text-white'
        >
          {title}
        </Text>
        <Text className='mt-4 font-pregular text-sm leading-6 text-gray-100'>
          {description}
        </Text>

        {children}

        {actionLabel && onAction ? (
          <Pressable
            accessibilityRole='button'
            disabled={actionDisabled}
            onPress={onAction}
            className={`mt-7 h-14 items-center justify-center rounded-2xl ${
              actionDisabled ? 'bg-secondary/60' : 'bg-secondary'
            }`}
          >
            <Text className='font-pbold text-base text-primary'>
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </RefreshScrollView>
  </SafeAreaView>
)

export default BlankPage
