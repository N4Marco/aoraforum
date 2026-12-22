import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'
import ScreenHeader from '@/shared/ui/ScreenHeader'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import ActionButton from '@/shared/ui/ActionButton'
import useConfirmation from '@/shared/hooks/useConfirmation'
import useSystemSettings from '@/features/administration/hooks/useSystemSettings'
import { systemSettingFields } from '@/features/administration/constants/systemSettings'

export default function SystemSettingsScreen() {
  const form = useSystemSettings()
  const confirmation = useConfirmation()
  const busy = form.loading || confirmation.confirmationProps.busy
  const submit = () => {
    try {
      const value = form.request()
      confirmation.requestConfirmation({
        title: 'Lưu cấu hình hệ thống?',
        message:
          'Giới hạn mới áp dụng cho các thao tác tiếp theo. Thay đổi ngưỡng báo cáo sẽ cập nhật những bài đủ điều kiện trong hàng chờ vi phạm.',
        confirmLabel: 'Lưu cấu hình',
        onConfirm: async () => {
          await form.save(value)
          Toast.show({ type: 'success', text1: 'Đã cập nhật cấu hình' })
        }
      })
    } catch (failure) {
      form.setError(
        failure instanceof Error ? failure.message : 'Kiểm tra lại cấu hình.'
      )
    }
  }
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <ScreenHeader title='Cấu hình hệ thống' />
      <KeyboardAvoidingView
        className='flex-1'
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps='handled'
          keyboardDismissMode='on-drag'
          contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 20 }}
        >
          {form.error ? (
            <View className='gap-3'>
              <Text className='text-red-300'>{form.error}</Text>
              <ActionButton
                title='Tải lại cấu hình'
                disabled={busy}
                onPress={() => void form.reload()}
              />
            </View>
          ) : null}
          {form.loading ? (
            <ActivityIndicator color='#FF9C01' />
          ) : form.settings ? (
            <>
              {systemSettingFields.map((field) => (
                <View key={field.key} className='gap-2'>
                  <Text className='text-sm text-white'>{field.label}</Text>
                  <TextInput
                    accessibilityLabel={field.label}
                    keyboardType='number-pad'
                    editable={!busy}
                    value={form.fields[field.key] ?? ''}
                    onChangeText={(value) =>
                      form.setFields((current) => ({
                        ...current,
                        [field.key]: value
                      }))
                    }
                    maxLength={6}
                    className='min-h-12 rounded-xl border border-black-200 bg-black-100 px-4 text-sm text-white'
                  />
                  <Text className='text-xs text-gray-100'>
                    Từ {field.min} đến {field.max}
                    {field.key === 'reportThreshold'
                      ? ' · Mỗi tài khoản tính một lượt báo cáo trong đợt đang mở.'
                      : ''}
                  </Text>
                </View>
              ))}
              <ActionButton
                title='Lưu cấu hình'
                primary
                disabled={busy}
                onPress={submit}
              />
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <ConfirmationModal {...confirmation.confirmationProps} />
    </SafeAreaView>
  )
}
