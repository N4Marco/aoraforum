import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import type { RichEditorDialogKind } from './rich-editor.types'

interface Props {
  dialog: RichEditorDialogKind | null
  url: string
  label: string
  error: string | null
  onClose: () => void
  onUrlChange: (value: string) => void
  onLabelChange: (value: string) => void
  onConfirm: () => void
}

export default function RichEditorDialog({
  dialog,
  url,
  label,
  error,
  onClose,
  onUrlChange,
  onLabelChange,
  onConfirm
}: Props) {
  return (
    <Modal
      visible={dialog !== null}
      transparent
      animationType='slide'
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className='flex-1 justify-end bg-black/60'
      >
        <Pressable
          accessibilityLabel='Đóng'
          style={{ flex: 1 }}
          onPress={onClose}
        />
        <SafeAreaView
          edges={['bottom']}
          className='rounded-t-3xl bg-primary p-6'
        >
          <Text className='mb-4 font-psemibold text-lg text-white'>
            {dialog === 'caption' ? 'Chú thích media' : 'Chèn liên kết'}
          </Text>
          {dialog !== 'caption' ? (
            <TextInput
              accessibilityLabel='Địa chỉ liên kết'
              value={url}
              onChangeText={onUrlChange}
              autoCapitalize='none'
              autoCorrect={false}
              autoFocus
              placeholder={
                dialog === 'youtube'
                  ? 'https://www.youtube.com/watch?v=...'
                  : 'https://...'
              }
              placeholderTextColor='#74748A'
              className='mb-3 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
            />
          ) : null}
          {dialog !== 'youtube' ? (
            <TextInput
              accessibilityLabel='Chữ hiển thị'
              value={label}
              onChangeText={onLabelChange}
              placeholder={
                dialog === 'caption'
                  ? 'Chú thích ảnh hoặc video'
                  : 'Chữ hiển thị (để trống để dùng chữ đang chọn)'
              }
              placeholderTextColor='#74748A'
              maxLength={2000}
              className='mb-3 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
            />
          ) : null}
          {error ? (
            <Text className='mb-3 text-sm text-red-300'>{error}</Text>
          ) : null}
          <Pressable
            accessibilityRole='button'
            onPress={onConfirm}
            className='items-center rounded-xl bg-secondary p-4'
          >
            <Text className='font-psemibold text-primary'>Áp dụng</Text>
          </Pressable>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  )
}
