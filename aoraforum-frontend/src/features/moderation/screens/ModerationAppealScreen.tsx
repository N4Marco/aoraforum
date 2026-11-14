import { useCallback, useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { useRouter } from 'expo-router'
import { moderationApi } from '@/features/moderation/api/moderationApi'
import { postError } from '@/features/content/api/postApi'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import PreviewImage from '@/shared/ui/PreviewImage'
import ActionButton from '@/shared/ui/ActionButton'
import ModerationPage from '@/features/moderation/components/ModerationPage'
import ModerationSnapshot from '@/features/moderation/components/ModerationSnapshot'
import ModerationDecisionDetails from '@/features/moderation/components/ModerationDecisionDetails'
import useModerationResource from '@/features/moderation/hooks/useModerationResource'
import useConfirmation from '@/shared/hooks/useConfirmation'
import { moderationStatuses } from '@/features/moderation/constants/moderation'

export default function ModerationAppealScreen({ id }: { id: string }) {
  const router = useRouter()
  const loader = useCallback(() => moderationApi.appeal(id), [id])
  const resource = useModerationResource(loader)
  const data = resource.data
  const [reason, setReason] = useState('')
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const resolve = (accept: boolean) => {
    if (!data || !reason.trim()) {
      return
    }
    requestConfirmation({
      title: accept ? 'Chấp nhận khiếu nại?' : 'Từ chối khiếu nại?',
      message: accept
        ? 'Hoàn tác hình phạt có thể hoàn tác và thông báo kết quả cho người khiếu nại.'
        : 'Giữ nguyên hình phạt và gửi lý do cho người khiếu nại.',
      confirmLabel: accept ? 'Chấp nhận' : 'Từ chối',
      destructive: !accept,
      onConfirm: async () => {
        try {
          resource.setData(
            await moderationApi.resolveAppeal(id, data.version, accept, reason)
          )
          setReason('')
        } catch (error) {
          await resource.load()
          throw new Error(postError(error))
        }
      }
    })
  }
  return (
    <>
      <ModerationPage
        title='Chi tiết khiếu nại'
        loading={resource.loading}
        error={resource.error}
        onRefresh={resource.load}
      >
        {data ? (
          <>
            <Text className='text-xs text-secondary'>
              {moderationStatuses[data.status]} ·{' '}
              {new Date(data.submittedAt).toLocaleString('vi-VN')}
            </Text>
            <View className='rounded-2xl border border-black-200 p-4'>
              <ModerationSnapshot snapshot={data.action.beforeState} />
            </View>
            <Text className='font-psemibold text-base text-white'>
              Quyết định gốc
            </Text>
            <ModerationDecisionDetails action={data.action} />
            <Text className='font-psemibold text-base text-white'>
              Giải trình
            </Text>
            <Text className='text-sm leading-6 text-gray-100'>
              {data.reason}
            </Text>
            {data.media.map((image) => (
              <PreviewImage
                key={image.id}
                source={{ uri: image.url }}
                style={{ width: '100%', height: 240, borderRadius: 12 }}
              />
            ))}
            {data.resolution ? (
              <View className='gap-3 rounded-xl border border-black-200 bg-black-100 p-4'>
                <Text className='font-psemibold text-base text-white'>
                  Kết quả: {moderationStatuses[data.status]}
                </Text>
                <Text className='text-sm leading-6 text-gray-100'>
                  Lý do: {data.resolution}
                </Text>
                <Text className='text-sm text-white'>
                  Người xử lý: {data.resolverName ?? 'Chưa có thông tin'}
                </Text>
                {data.resolvedAt ? (
                  <Text className='text-xs text-gray-100'>
                    Thời gian:{' '}
                    {new Date(data.resolvedAt).toLocaleString('vi-VN')}
                  </Text>
                ) : null}
              </View>
            ) : null}
            {data.canResolve ? (
              <>
                <ActionButton
                  title='Xem hồ sơ và lịch sử xử lý'
                  onPress={() =>
                    router.push({
                      pathname: '/moderation-case',
                      params: { id: data.action.caseId }
                    })
                  }
                />
                <TextInput
                  multiline
                  maxLength={4000}
                  value={reason}
                  onChangeText={setReason}
                  editable={!confirmationProps.busy}
                  placeholder='Đánh giá và lý do xử lý khiếu nại'
                  placeholderTextColor='#74748A'
                  textAlignVertical='top'
                  className='min-h-28 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
                />
                <ActionButton
                  title='Chấp nhận khiếu nại'
                  primary
                  disabled={!reason.trim() || confirmationProps.busy}
                  onPress={() => resolve(true)}
                />
                <ActionButton
                  title='Từ chối khiếu nại'
                  danger
                  disabled={!reason.trim() || confirmationProps.busy}
                  onPress={() => resolve(false)}
                />
              </>
            ) : null}
            {data.resolveBlockedReason ? (
              <Text className='rounded-xl border border-black-200 bg-black-100 p-4 text-sm leading-6 text-gray-100'>
                {data.resolveBlockedReason}
              </Text>
            ) : null}
          </>
        ) : null}
      </ModerationPage>
      <ConfirmationModal {...confirmationProps} />
    </>
  )
}
