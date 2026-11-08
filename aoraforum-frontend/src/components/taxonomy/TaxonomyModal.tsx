import type { PropsWithChildren } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

export default function TaxonomyModal({
  title,
  busy,
  error,
  submitLabel = 'Lưu',
  destructive = false,
  onClose,
  onSubmit,
  children
}: PropsWithChildren<{
  title: string
  busy: boolean
  error: string | null
  submitLabel?: string
  destructive?: boolean
  onClose: () => void
  onSubmit: () => void
}>) {
  return (
    <Modal
      visible
      animationType='slide'
      onRequestClose={busy ? undefined : onClose}
    >
      <SafeAreaView className='flex-1 bg-primary'>
        <View className='flex-row items-center justify-between border-b border-black-200 px-4 py-3'>
          <Text
            accessibilityRole='header'
            className='flex-1 font-psemibold text-lg text-white'
          >
            {title}
          </Text>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Đóng'
            disabled={busy}
            onPress={onClose}
            className='h-12 w-12 items-center justify-center'
          >
            <Ionicons name='close' size={25} color='#CDCDE0' />
          </Pressable>
        </View>
        <KeyboardAvoidingView
          className='flex-1'
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps='handled'
            contentContainerStyle={{
              padding: 24,
              paddingBottom: 48
            }}
          >
            {children}
            {error ? (
              <Text
                accessibilityRole='alert'
                className='mb-4 leading-6 text-red-300'
              >
                {error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole='button'
              accessibilityState={{
                disabled: busy
              }}
              disabled={busy}
              onPress={onSubmit}
              className={`min-h-14 items-center justify-center rounded-2xl px-4 ${destructive ? 'bg-red-400' : 'bg-secondary'} ${busy ? 'opacity-50' : ''}`}
            >
              {busy ? (
                <ActivityIndicator color='#161622' />
              ) : (
                <Text className='font-psemibold text-primary'>
                  {submitLabel}
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}
