import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export interface ConfirmationModalProps {
  visible: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  destructive: boolean
  hideCancel?: boolean
  busy: boolean
  error: string | null
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmationModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive,
  hideCancel = false,
  busy,
  error,
  onConfirm,
  onCancel
}: ConfirmationModalProps) {
  if (!visible) return null

  return (
    <Modal transparent visible animationType='fade' onRequestClose={onCancel}>
      <View className='flex-1 items-center justify-center bg-black/70 px-6'>
        <Pressable
          accessibilityLabel='Đóng xác nhận'
          disabled={busy}
          onPress={onCancel}
          className='absolute inset-0'
        />
        <View
          accessibilityViewIsModal
          className='w-full max-w-md rounded-3xl border border-black-200 bg-primary p-6'
        >
          <View className='mb-4 h-12 w-12 items-center justify-center rounded-2xl bg-black-100'>
            <Ionicons
              name={
                destructive ? 'alert-circle-outline' : 'help-circle-outline'
              }
              size={28}
              color={destructive ? '#FCA5A5' : '#FF9C01'}
            />
          </View>
          <Text
            accessibilityRole='header'
            className='font-psemibold text-lg text-white'
          >
            {title}
          </Text>
          <Text className='mt-2 text-sm leading-6 text-gray-100'>
            {message}
          </Text>
          {error ? (
            <Text
              accessibilityRole='alert'
              className='mt-3 text-sm leading-6 text-red-300'
            >
              {error}
            </Text>
          ) : null}
          <View className='mt-6 flex-row gap-3'>
            {!hideCancel ? (
              <Pressable
                accessibilityRole='button'
                disabled={busy}
                onPress={onCancel}
                className='min-h-12 flex-1 items-center justify-center rounded-xl border border-black-200 px-3'
              >
                <Text className='font-pmedium text-sm text-gray-100'>
                  {cancelLabel}
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole='button'
              disabled={busy}
              onPress={onConfirm}
              className={`min-h-12 flex-1 items-center justify-center rounded-xl px-3 ${destructive ? 'bg-red-400' : 'bg-secondary'} ${busy ? 'opacity-50' : ''}`}
            >
              {busy ? (
                <ActivityIndicator color='#161622' />
              ) : (
                <Text className='font-psemibold text-sm text-primary'>
                  {confirmLabel}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}
