import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { useRouter } from 'expo-router'
import Toast from 'react-native-toast-message'
import { moderationApi } from '@/features/moderation/api/moderationApi'
import { postError } from '@/features/content/api/postApi'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import ActionButton from '@/shared/ui/ActionButton'
import ModerationPage from '@/features/moderation/components/ModerationPage'
import useConfirmation from '@/shared/hooks/useConfirmation'
import useModerationResource from '@/features/moderation/hooks/useModerationResource'
import {
  reportReasons,
  severityLabels
} from '@/features/moderation/constants/moderation'

export default function ContentReportScreen({ id }: { id: string }) {
  const router = useRouter()
  const resource = useModerationResource(moderationApi.policies)
  const [selected, setSelected] = useState<string[]>([])
  const [details, setDetails] = useState('')
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const busy = confirmationProps.busy
  return (
    <>
      <ModerationPage
        title='Báo cáo nội dung'
        loading={resource.loading}
        error={resource.error}
        onRefresh={resource.load}
      >
        <Text className='text-sm leading-6 text-gray-100'>
          Chọn ít nhất một lý do. Báo cáo sẽ được kiểm duyệt trong phạm vi
          chuyên mục.
        </Text>
        <View className='gap-2'>
          {resource.data?.map((policy) => (
            <Pressable
              key={policy.reason}
              accessibilityRole='checkbox'
              accessibilityState={{ checked: selected.includes(policy.reason) }}
              disabled={busy}
              onPress={() =>
                setSelected((current) =>
                  current.includes(policy.reason)
                    ? current.filter((x) => x !== policy.reason)
                    : [...current, policy.reason]
                )
              }
              className={`flex-row items-center justify-between gap-2 rounded-xl border p-4 ${selected.includes(policy.reason) ? 'border-secondary bg-secondary/10' : 'border-black-200 bg-black-100'}`}
            >
              <Text className='flex-1 text-sm text-white'>
                {reportReasons[policy.reason] ?? policy.reason}
              </Text>
              <Text className='text-xs text-secondary'>
                {selected.includes(policy.reason)
                  ? '✓'
                  : severityLabels[policy.severity]}
              </Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          value={details}
          onChangeText={setDetails}
          editable={!busy}
          multiline
          maxLength={4000}
          placeholder='Mô tả hoặc bằng chứng bổ sung (không bắt buộc)'
          placeholderTextColor='#74748A'
          className='min-h-28 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
          textAlignVertical='top'
        />
        <ActionButton
          title='Gửi báo cáo'
          primary
          disabled={!selected.length || busy}
          onPress={() =>
            requestConfirmation({
              title: 'Gửi báo cáo?',
              message:
                'Báo cáo đúng sự thật giúp cộng đồng xử lý nội dung vi phạm.',
              confirmLabel: 'Gửi báo cáo',
              onConfirm: async () => {
                try {
                  await moderationApi.report(id, selected, details)
                  setSelected([])
                  setDetails('')
                  Toast.show({ type: 'success', text1: 'Đã gửi báo cáo' })
                  router.back()
                } catch (error) {
                  throw new Error(postError(error))
                }
              }
            })
          }
        />
      </ModerationPage>
      <ConfirmationModal {...confirmationProps} />
    </>
  )
}
