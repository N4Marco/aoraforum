import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Switch,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import ScreenHeader from '@/shared/ui/ScreenHeader'
import ActionButton from '@/shared/ui/ActionButton'
import ModerationChoices from '@/features/moderation/components/ModerationChoices'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import AnnouncementContent from '@/features/notification/components/AnnouncementContent'
import AnnouncementField from '@/features/notification/components/AnnouncementField'
import useConfirmation from '@/shared/hooks/useConfirmation'
import useAnnouncementEditor from '@/features/notification/hooks/useAnnouncementEditor'
import { announcementKinds } from '@/features/notification/constants/announcement'
import type { AnnouncementKind } from '@/features/notification/dto/AnnouncementResponse'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'

export default function AnnouncementEditorScreen() {
  const { id, sourceId } = useLocalSearchParams<{
    id?: string
    sourceId?: string
  }>()
  const form = useAnnouncementEditor(id, sourceId)
  const router = useRouter()
  const confirmation = useConfirmation()
  const submit = () => {
    try {
      const value = form.request()
      form.setError(null)
      confirmation.requestConfirmation({
        title: form.item
          ? 'Lưu thay đổi thông báo?'
          : form.scheduled
            ? 'Lên lịch thông báo?'
            : 'Gửi thông báo ngay?',
        message: `${value.title}\n${form.scheduled ? `Gửi lúc ${new Date(value.publishAt).toLocaleString('vi-VN')}.` : 'Thông báo sẽ được gửi tới các tài khoản đang hoạt động.'}`,
        confirmLabel: form.item
          ? 'Lưu thay đổi'
          : form.scheduled
            ? 'Lên lịch'
            : 'Gửi ngay',
        onConfirm: async () => {
          const saved = await form.save(value)
          if (!id) router.setParams({ id: saved.id })
        }
      })
    } catch (failure) {
      form.setError(
        failure instanceof Error ? failure.message : 'Kiểm tra lại thông tin.'
      )
    }
  }
  const cancel = () => {
    if (!form.cancelReason.trim()) {
      form.setError('Nhập lý do hủy thông báo.')
      return
    }
    confirmation.requestConfirmation({
      title: 'Hủy thông báo?',
      destructive: true,
      confirmLabel: 'Hủy thông báo',
      message: form.item?.publishedAt
        ? 'Lịch bảo trì đã gửi sẽ được đánh dấu đã hủy và gửi thông báo hủy tới người dùng.'
        : 'Thông báo này sẽ không được gửi.',
      onConfirm: form.cancel
    })
  }
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <ScreenHeader
        title={
          form.item
            ? 'Thông báo hệ thống'
            : sourceId
              ? 'Thông báo lại'
              : 'Tạo thông báo'
        }
      />
      <KeyboardAvoidingView
        className='flex-1'
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <RefreshScrollView
          onRefresh={form.reload}
          refreshDisabled={form.editing || confirmation.confirmationProps.busy}
          keyboardShouldPersistTaps='handled'
          keyboardDismissMode='on-drag'
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
        >
          {form.error ? (
            <Text className='text-sm text-red-300'>{form.error}</Text>
          ) : null}
          {form.loading ? (
            <ActivityIndicator color='#FF9C01' />
          ) : !form.ready ? (
            <ActionButton title='Thử lại' onPress={() => void form.reload()} />
          ) : form.editing ? (
            <>
              {sourceId && !form.item ? (
                <Text className='text-sm leading-6 text-gray-100'>
                  Đã dùng thông tin từ thông báo cũ. Kiểm tra nội dung và thời
                  gian trước khi gửi thông báo mới.
                </Text>
              ) : null}
              <ModerationChoices
                options={announcementKinds}
                value={form.kind}
                onChange={(value) => form.setKind(value as AnnouncementKind)}
              />
              <AnnouncementField
                label='Tiêu đề'
                value={form.title}
                onChange={form.setTitle}
              />
              <AnnouncementField
                label='Nội dung'
                value={form.body}
                onChange={form.setBody}
                multiline
                maxLength={4000}
              />
              <View className='flex-row items-center justify-between gap-3'>
                <Text className='text-sm text-white'>Hẹn giờ gửi</Text>
                <Switch
                  value={form.scheduled}
                  onValueChange={form.setScheduled}
                  trackColor={{ true: '#FF9C01' }}
                />
              </View>
              {form.scheduled ? (
                <AnnouncementField
                  label='Thời gian gửi'
                  placeholder='dd/mm/yyyy hh:mm'
                  value={form.publishAt}
                  onChange={form.setPublishAt}
                  maxLength={16}
                />
              ) : null}
              {form.kind === 'MAINTENANCE' ? (
                <>
                  <AnnouncementField
                    label='Bắt đầu bảo trì dự kiến'
                    placeholder='dd/mm/yyyy hh:mm'
                    value={form.startsAt}
                    onChange={form.setStartsAt}
                    maxLength={16}
                  />
                  <AnnouncementField
                    label='Kết thúc bảo trì dự kiến'
                    placeholder='dd/mm/yyyy hh:mm'
                    value={form.endsAt}
                    onChange={form.setEndsAt}
                    maxLength={16}
                  />
                  <Text className='text-xs leading-5 text-gray-100'>
                    Chỉ lên lịch thông báo. Ứng dụng vẫn hoạt động bình thường
                    trong thời gian dự kiến.
                  </Text>
                </>
              ) : null}
              <ActionButton
                title={
                  form.item
                    ? 'Lưu thay đổi'
                    : form.scheduled
                      ? 'Lên lịch thông báo'
                      : 'Gửi thông báo'
                }
                primary
                onPress={submit}
              />
              {form.item ? (
                <ActionButton
                  title='Hủy chỉnh sửa'
                  onPress={() => {
                    form.setEditing(false)
                    void form.reload()
                  }}
                />
              ) : null}
            </>
          ) : form.item ? (
            <>
              <AnnouncementContent item={form.item} />
              {form.item.status === 'PUBLISHED' ||
              form.item.status === 'PUBLISHING' ? (
                <Text className='text-xs text-gray-100'>
                  Đã tạo thông báo cho {form.item.recipientCount} tài khoản.
                </Text>
              ) : null}
              {form.item.canEdit ? (
                <ActionButton
                  title='Chỉnh sửa'
                  icon='pencil-outline'
                  onPress={() => form.setEditing(true)}
                />
              ) : null}
              {form.item.canCancel ? (
                <View className='mt-3 gap-3 border-t border-black-200 pt-4'>
                  <AnnouncementField
                    label='Lý do hủy'
                    value={form.cancelReason}
                    onChange={form.setCancelReason}
                    maxLength={1000}
                    multiline
                  />
                  <ActionButton title='Hủy thông báo' danger onPress={cancel} />
                </View>
              ) : null}
            </>
          ) : null}
        </RefreshScrollView>
      </KeyboardAvoidingView>
      <ConfirmationModal {...confirmation.confirmationProps} />
    </SafeAreaView>
  )
}
