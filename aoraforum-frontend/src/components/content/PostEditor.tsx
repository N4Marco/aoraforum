import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Switch,
  Text,
  TextInput,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import ConfirmationModal from '@/components/ConfirmationModal'
import RefreshScrollView from '@/components/RefreshScrollView'
import CategoryChoice from '@/components/taxonomy/CategoryChoice'
import usePostEditor from '@/hooks/content/usePostEditor'
import useConfirmation from '@/hooks/useConfirmation'
import PostBlockEditor from './PostBlockEditor'
import PostBodyView from './PostBodyView'
import PostButton from './PostButton'
import PostTagPicker from './PostTagPicker'
import PostConflictView from './PostConflictView'

const blockOptions = [
  { type: 'text', title: '+ Đoạn' },
  { type: 'heading', title: '+ Tiêu đề' },
  { type: 'quote', title: '+ Trích dẫn' },
  { type: 'bullet', title: '+ Danh sách' },
  { type: 'link', title: '+ Link' }
] as const

export default function PostEditor({
  id,
  recovery
}: {
  id?: string
  recovery?: string
}) {
  const editor = usePostEditor(id, recovery)
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const disabled =
    editor.loading || editor.busy || editor.blocked || !!editor.conflict
  const payload = editor.draft.payload

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-row items-center gap-3 px-4 py-3'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại và giữ nháp'
          disabled={editor.busy}
          onPress={editor.back}
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='arrow-back' size={25} color='white' />
        </Pressable>
        <Text className='flex-1 font-psemibold text-lg text-white'>
          {id ? 'Chỉnh sửa bài viết' : 'Viết bài mới'}
        </Text>
        <Pressable
          disabled={editor.loading || editor.busy}
          onPress={() => editor.setPreview(!editor.preview)}
          className='p-3'
        >
          <Text className='text-sm text-secondary'>
            {editor.preview ? 'Soạn thảo' : 'Xem trước'}
          </Text>
        </Pressable>
      </View>
      <KeyboardAvoidingView
        className='flex-1'
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <RefreshScrollView
          refreshDisabled
          contentContainerStyle={{ padding: 24, paddingBottom: 60 }}
          keyboardShouldPersistTaps='handled'
          keyboardDismissMode='on-drag'
        >
          {editor.loading ? <ActivityIndicator color='#FF9C01' /> : null}
          <Text className='mb-5 text-xs leading-5 text-gray-100'>
            Nháp tự lưu trên thiết bị. Nhấn Lưu nháp để đồng bộ server, hoặc Gửi
            bài để đăng/duyệt.
          </Text>
          {editor.conflict ? (
            <View className='mb-5 gap-3 rounded-2xl border border-secondary/40 p-4'>
              <Text className='font-psemibold text-white'>
                Có thay đổi ở phiên khác
              </Text>
              <Text className='text-sm leading-6 text-gray-100'>
                Bản đang soạn đã được giữ lại thành bản khôi phục. Chọn bản
                server hoặc giữ bản local để tiếp tục sửa; dữ liệu chưa tự ghi
                đè.
              </Text>
              <PostConflictView
                server={editor.conflict.server}
                local={editor.conflict.local}
              />
              <PostButton
                title='Dùng bản server'
                onPress={() => editor.resolveConflict(false)}
              />
              <PostButton
                title='Giữ bản đang soạn'
                onPress={() => editor.resolveConflict(true)}
              />
            </View>
          ) : null}
          {editor.error ? (
            <Text
              accessibilityRole='alert'
              className='mb-4 text-sm leading-6 text-red-300'
            >
              {editor.error}
            </Text>
          ) : null}
          {editor.preview ? (
            <View>
              <Text className='mb-5 font-pbold text-2xl text-white'>
                {payload.title || 'Chưa có tiêu đề'}
              </Text>
              <PostBodyView
                blocks={payload.body.blocks}
                media={editor.draft.media}
              />
            </View>
          ) : (
            <View>
              <Text className='mb-2 font-pmedium text-white'>Tiêu đề</Text>
              <TextInput
                accessibilityLabel='Tiêu đề bài viết'
                value={payload.title}
                onChangeText={(title) => editor.change({ title })}
                editable={!disabled}
                maxLength={300}
                multiline
                placeholder='Tiêu đề bài viết'
                placeholderTextColor='#74748A'
                className='mb-5 rounded-2xl border border-black-200 bg-black-100 p-4 text-xl text-white'
              />
              <CategoryChoice
                label='Chuyên mục'
                value={payload.categoryId}
                options={editor.categories.filter(
                  (category) => category.interactive
                )}
                emptyLabel='Chọn chuyên mục'
                disabled={disabled}
                onChange={(categoryId) => editor.change({ categoryId })}
              />
              <PostTagPicker
                tags={editor.tags}
                groups={editor.groups}
                selected={payload.tagIds}
                disabled={disabled}
                onChange={(tagIds) => editor.change({ tagIds })}
              />
              <View className='mb-5 flex-row items-center justify-between'>
                <Text className='text-sm text-white'>Nội dung có spoiler</Text>
                <Switch
                  value={payload.spoiler}
                  disabled={disabled}
                  onValueChange={(spoiler) => editor.change({ spoiler })}
                  trackColor={{ false: '#74748A', true: '#FF9C01' }}
                />
              </View>
              {payload.body.blocks.map((block, index) => (
                <PostBlockEditor
                  key={block.id}
                  block={block}
                  media={editor.draft.media}
                  index={index}
                  count={payload.body.blocks.length}
                  disabled={disabled}
                  onChange={(patch) => editor.changeBlock(block.id, patch)}
                  onMove={(direction) => editor.moveBlock(index, direction)}
                  onRemove={() =>
                    requestConfirmation({
                      title: 'Xóa đoạn nội dung?',
                      message: 'Bỏ đoạn này khỏi bản đang soạn?',
                      confirmLabel: 'Xóa đoạn',
                      destructive: true,
                      onConfirm: () => editor.removeBlock(block.id)
                    })
                  }
                />
              ))}
              <View className='mb-5 flex-row flex-wrap gap-2'>
                {blockOptions.map((option) => (
                  <PostButton
                    key={option.type}
                    title={option.title}
                    disabled={disabled}
                    onPress={() => editor.addBlock(option.type)}
                  />
                ))}
                <PostButton
                  title='+ Ảnh / Video'
                  disabled={disabled}
                  onPress={() => void editor.chooseMedia()}
                />
              </View>
              <TextInput
                accessibilityLabel='Tóm tắt thay đổi'
                value={payload.changeSummary}
                onChangeText={(changeSummary) =>
                  editor.change({ changeSummary })
                }
                editable={!disabled}
                maxLength={1000}
                placeholder='Tóm tắt thay đổi (nếu sửa bài)'
                placeholderTextColor='#74748A'
                className='mb-5 rounded-xl border border-black-200 p-4 text-white'
              />
            </View>
          )}
          {editor.busy ? (
            <ActivityIndicator className='my-4' color='#FF9C01' />
          ) : null}
          <View className='mt-5 gap-3'>
            <PostButton
              title='Lưu nháp'
              disabled={disabled}
              onPress={() => void editor.save(false)}
            />
            <PostButton
              title='Gửi bài'
              disabled={disabled}
              onPress={() => void editor.save(true)}
            />
          </View>
        </RefreshScrollView>
      </KeyboardAvoidingView>
      <ConfirmationModal {...confirmationProps} />
    </SafeAreaView>
  )
}
