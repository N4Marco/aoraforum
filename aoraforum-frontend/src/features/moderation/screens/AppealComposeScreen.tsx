import { useCallback, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import Toast from 'react-native-toast-message'
import { moderationApi } from '@/features/moderation/api/moderationApi'
import { postError } from '@/features/content/api/postApi'
import type { PostDraftMedia } from '@/features/content/model/types'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import PreviewImage from '@/shared/ui/PreviewImage'
import ModerationPage from '@/features/moderation/components/ModerationPage'
import ModerationSnapshot from '@/features/moderation/components/ModerationSnapshot'
import ActionButton from '@/shared/ui/ActionButton'
import useConfirmation from '@/shared/hooks/useConfirmation'
import useModerationResource from '@/features/moderation/hooks/useModerationResource'
import ModerationDecisionDetails from '@/features/moderation/components/ModerationDecisionDetails'
import useCountdown from '@/shared/hooks/useCountdown'

export default function AppealComposeScreen({ id }: { id: string }) {
  const router = useRouter()
  const loader = useCallback(() => moderationApi.action(id), [id])
  const resource = useModerationResource(loader)
  const appealDeadline = useCountdown(resource.data?.appealUntil)
  const [reason, setReason] = useState('')
  const [images, setImages] = useState<PostDraftMedia[]>([])
  const [uploading, setUploading] = useState(false)
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const busy = uploading || confirmationProps.busy
  const choose = async () => {
    setUploading(true)
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85
      })
      if (result.canceled) {
        return
      }
      const image = result.assets[0]
      const uploaded = await moderationApi.upload(
        image.uri,
        image.mimeType ?? 'image/jpeg'
      )
      setImages((current) => [...current, uploaded].slice(0, 5))
    } catch (error) {
      resource.setError(postError(error))
    } finally {
      setUploading(false)
    }
  }
  return (
    <>
      <ModerationPage
        title='Khiếu nại / Giải trình'
        loading={resource.loading}
        error={resource.error}
        onRefresh={resource.load}
      >
        {resource.data ? (
          <>
            <View className='rounded-2xl border border-black-200 p-4'>
              <ModerationSnapshot snapshot={resource.data.beforeState} />
            </View>
            <Text className='font-psemibold text-base text-white'>
              Quyết định xử lý
            </Text>
            <ModerationDecisionDetails action={resource.data} />
            {resource.data.canAppeal && !appealDeadline.expired ? (
              <>
                <Text className='text-xs leading-5 text-gray-100'>
                  Bằng chứng tối đa 5 ảnh, mỗi ảnh 5 MB.
                </Text>
                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  editable={!busy}
                  multiline
                  maxLength={4000}
                  textAlignVertical='top'
                  placeholder='Lý do khiếu nại và giải trình của bạn'
                  placeholderTextColor='#74748A'
                  className='min-h-32 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
                />
                {images.map((image) => (
                  <View key={image.id} className='gap-2'>
                    <PreviewImage
                      source={{ uri: image.url }}
                      style={{ width: '100%', height: 200, borderRadius: 12 }}
                    />
                    <Pressable
                      accessibilityRole='button'
                      disabled={busy}
                      onPress={() =>
                        setImages((current) =>
                          current.filter((x) => x.id !== image.id)
                        )
                      }
                    >
                      <Text className='py-2 text-sm text-red-300'>Bỏ ảnh</Text>
                    </Pressable>
                  </View>
                ))}
                <ActionButton
                  title={
                    uploading
                      ? 'Đang tải ảnh...'
                      : `Thêm ảnh (${images.length}/5)`
                  }
                  icon='image-outline'
                  disabled={busy || images.length === 5}
                  onPress={() => void choose()}
                />
                <ActionButton
                  title='Gửi khiếu nại'
                  primary
                  disabled={busy || !reason.trim()}
                  onPress={() =>
                    requestConfirmation({
                      title: 'Gửi khiếu nại?',
                      message:
                        'Người kiểm duyệt sẽ xem xét giải trình và quyết định ban đầu.',
                      confirmLabel: 'Gửi khiếu nại',
                      onConfirm: async () => {
                        try {
                          const appeal = await moderationApi.sendAppeal(
                            id,
                            reason,
                            images.map((x) => x.id)
                          )
                          Toast.show({
                            type: 'success',
                            text1: 'Đã gửi khiếu nại'
                          })
                          router.replace({
                            pathname: '/moderation-appeal',
                            params: { id: appeal.id }
                          })
                        } catch (error) {
                          await resource.load()
                          throw new Error(postError(error))
                        }
                      }
                    })
                  }
                />
              </>
            ) : (
              <Text className='text-sm text-gray-100'>
                Quyết định đã được hoàn tác, đã có đơn đang chờ hoặc đã hết thời
                hạn khiếu nại.
              </Text>
            )}
          </>
        ) : null}
      </ModerationPage>
      <ConfirmationModal {...confirmationProps} />
    </>
  )
}
