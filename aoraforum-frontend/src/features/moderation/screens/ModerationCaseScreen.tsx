import { useCallback, useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { moderationApi } from '@/features/moderation/api/moderationApi'
import { postError } from '@/features/content/api/postApi'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import ActionButton from '@/shared/ui/ActionButton'
import ModerationPage from '@/features/moderation/components/ModerationPage'
import ModerationContent from '@/features/moderation/components/ModerationContent'
import ModerationChoices from '@/features/moderation/components/ModerationChoices'
import SeverityBadge, {
  SeverityChoices
} from '@/features/moderation/components/SeverityBadge'
import ModerationDecisionDetails from '@/features/moderation/components/ModerationDecisionDetails'
import useModerationResource from '@/features/moderation/hooks/useModerationResource'
import useConfirmation from '@/shared/hooks/useConfirmation'
import {
  moderationActions,
  reportReasons
} from '@/features/moderation/constants/moderation'
import { useAuthStore } from '@/features/auth/model/authStore'

export default function ModerationCaseScreen({ id }: { id: string }) {
  const loader = useCallback(() => moderationApi.case(id), [id])
  const resource = useModerationResource(loader)
  const data = resource.data
  const isAdmin = useAuthStore((s) => !!s.user?.roles.includes('ADMIN'))
  const actor = useAuthStore((s) => s.user?.id)
  const [action, setAction] = useState<string | null>(null)
  const selectedAction =
    action ?? (data?.reportCount ? 'RESTORE_PUBLISHED' : 'WARN')
  const [severity, setSeverity] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [unlockReason, setUnlockReason] = useState('')
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const busy = confirmationProps.busy
  const options = Object.fromEntries(
    Object.entries(moderationActions).filter(
      ([key]) =>
        ![
          'MARK_FALSE_REPORT',
          'COMPENSATE_APPEAL',
          'UNLOCK_ACCOUNT',
          ...(!data?.reportCount ? ['RESTORE_PUBLISHED'] : []),
          ...(!isAdmin ? ['PERMANENT_BAN'] : [])
        ].includes(key)
    )
  )
  const execute = (claim = false) => {
    if (!data) {
      return
    }
    if (!claim && !reason.trim()) {
      resource.setError('Nhập lý do và đánh giá trước khi xử lý.')
      return
    }
    requestConfirmation({
      title: claim ? 'Nhận xử lý hồ sơ?' : 'Áp dụng quyết định?',
      message: claim
        ? 'Hồ sơ sẽ được đánh dấu đang do bạn xử lý.'
        : 'Quyết định và lý do sẽ được lưu vào lịch sử, đồng thời thông báo người bị xử lý.',
      confirmLabel: claim ? 'Nhận xử lý' : 'Áp dụng',
      destructive: !claim && selectedAction !== 'RESTORE_PUBLISHED',
      onConfirm: async () => {
        try {
          const request = {
            version: data.version,
            action: selectedAction,
            severity: severity ?? data.severity,
            reason
          }
          resource.setData(
            claim
              ? await moderationApi.claim(data.id, data.version)
              : await moderationApi.resolve(data.id, request)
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
        title='Xử lý vi phạm'
        loading={resource.loading}
        error={resource.error}
        onRefresh={resource.load}
      >
        {data ? (
          <>
            <View className='flex-row flex-wrap items-center gap-3'>
              <Text className='text-sm text-gray-100'>
                {data.reportCount} báo cáo
              </Text>
              <SeverityBadge value={data.severity} />
            </View>
            <View className='rounded-2xl border border-black-200 p-4'>
              <ModerationContent id={data.postId} />
            </View>
            <Text className='font-psemibold text-base text-white'>
              Các báo cáo
            </Text>
            {!data.reports.length ? (
              <Text className='text-sm leading-6 text-gray-100'>
                Bài viết chưa có báo cáo. Quyết định chỉ được ghi nhận khi bạn
                xác nhận xử lý.
              </Text>
            ) : null}
            {data.reports.map((report) => (
              <View
                key={report.id}
                className='gap-2 rounded-xl border border-black-200 bg-black-100 p-4'
              >
                <Text className='text-sm text-white'>
                  {report.reasons.map((r) => reportReasons[r] ?? r).join(', ')}
                </Text>
                {report.details ? (
                  <Text className='text-sm text-gray-100'>
                    {report.details}
                  </Text>
                ) : null}
                <Text className='text-xs text-gray-100'>
                  {new Date(report.submittedAt).toLocaleString('vi-VN')}
                </Text>
              </View>
            ))}
            {data.canResolve ? (
              <>
                {!data.claimedBy || (isAdmin && data.claimedBy !== actor) ? (
                  <ActionButton
                    title={data.claimedBy ? 'Nhận lại xử lý' : 'Nhận xử lý'}
                    disabled={busy}
                    onPress={() => execute(true)}
                  />
                ) : null}
                <Text className='font-psemibold text-base text-white'>
                  Quyết định
                </Text>
                <ModerationChoices
                  options={options}
                  value={selectedAction}
                  onChange={setAction}
                  disabled={busy}
                />
                <Text className='text-sm text-white'>Mức độ vi phạm</Text>
                <SeverityChoices
                  value={severity ?? data.severity}
                  onChange={setSeverity}
                  disabled={busy}
                />
                <TextInput
                  multiline
                  maxLength={4000}
                  value={reason}
                  onChangeText={setReason}
                  editable={!busy}
                  placeholder='Đánh giá, lý do và bằng chứng xử lý'
                  placeholderTextColor='#74748A'
                  textAlignVertical='top'
                  className='min-h-28 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
                />
                <ActionButton
                  title='Áp dụng quyết định'
                  primary
                  disabled={busy || !reason.trim()}
                  onPress={() => execute()}
                />
              </>
            ) : (
              <Text className='text-sm text-gray-100'>
                {data.status === 'RESOLVED'
                  ? 'Hồ sơ đã được xử lý.'
                  : 'Bạn không được xử lý hồ sơ có xung đột lợi ích hoặc hồ sơ đã do QTV khác nhận.'}
              </Text>
            )}
            {data.actions.map((a) => (
              <View key={a.id} className='gap-3'>
                <ModerationDecisionDetails action={a} />
                {a.canUnlockAccount ? (
                  <>
                    <TextInput
                      value={unlockReason}
                      onChangeText={setUnlockReason}
                      editable={!busy}
                      multiline
                      maxLength={4000}
                      placeholder='Lý do mở khóa tài khoản'
                      placeholderTextColor='#74748A'
                      className='rounded-xl border border-black-200 p-3 text-white'
                    />
                    <ActionButton
                      title='Mở khóa tài khoản'
                      disabled={busy || !unlockReason.trim()}
                      onPress={() =>
                        requestConfirmation({
                          title: 'Mở khóa tài khoản?',
                          message:
                            'Gỡ hạn chế khóa tài khoản do quyết định này. Lịch sử vi phạm vẫn được giữ.',
                          confirmLabel: 'Mở khóa',
                          onConfirm: async () => {
                            try {
                              await moderationApi.unlockAccount(
                                a.id,
                                unlockReason
                              )
                              await resource.load()
                              setUnlockReason('')
                            } catch (error) {
                              throw new Error(postError(error))
                            }
                          }
                        })
                      }
                    />
                  </>
                ) : null}
              </View>
            ))}
          </>
        ) : null}
      </ModerationPage>
      <ConfirmationModal {...confirmationProps} />
    </>
  )
}
