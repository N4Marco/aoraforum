import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  useAnimatedValue,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import CategoryChoice from '@/components/taxonomy/CategoryChoice'
import usePostEditor from '@/hooks/content/usePostEditor'
import PostBodyView from './PostBodyView'
import PostButton from './PostButton'
import PostConflictView from './PostConflictView'
import PostTagPicker from './PostTagPicker'
import RichPostEditor from './RichPostEditor'
import type { RichPostEditorHandle } from './RichPostEditor'

export default function PostEditor({
  id,
  recovery
}: {
  id?: string
  recovery?: string
}) {
  const editor = usePostEditor(id, recovery)
  const richEditor = useRef<RichPostEditorHandle>(null)
  const scroll = useRef<ScrollView>(null)
  const scrollOffset = useRef(0)
  const scrollY = useAnimatedValue(0)
  const [formTop, setFormTop] = useState(0)
  const actionInProgress = useRef(false)
  const [syncing, setSyncing] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const editorDisabled =
    editor.loading || editor.busy || editor.blocked || !!editor.conflict
  const disabled = editorDisabled || syncing
  const payload = editor.draft.payload
  const error = actionError ?? editor.error

  useEffect(() => {
    const listener = scrollY.addListener(({ value }) => {
      scrollOffset.current = value
    })
    return () => scrollY.removeListener(listener)
  }, [scrollY])

  const perform = useCallback(
    async (action: () => void | Promise<void>) => {
      if (actionInProgress.current || editor.busy) {
        return
      }

      actionInProgress.current = true
      setSyncing(true)
      setActionError(null)

      try {
        await richEditor.current?.flush()
        await action()
      } catch (failure) {
        setActionError(
          failure instanceof Error
            ? failure.message
            : 'Chưa cập nhật được nội dung đang soạn. Vui lòng thử lại.'
        )
      } finally {
        actionInProgress.current = false
        setSyncing(false)
      }
    },
    [editor.busy]
  )

  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        void perform(editor.back)
        return true
      })
      return () => listener.remove()
    }, [editor.back, perform])
  )

  const scrollToCaret = (distance: number) => {
    const nextOffset = Math.max(0, scrollOffset.current + distance)
    scroll.current?.scrollTo({ y: nextOffset, animated: true })
  }

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-row items-center gap-3 px-4 py-3'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại và giữ nháp'
          disabled={editor.busy || syncing}
          onPress={() => void perform(editor.back)}
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='arrow-back' size={25} color='white' />
        </Pressable>
        <Text className='flex-1 font-psemibold text-lg text-white'>
          {id ? 'Chỉnh sửa bài viết' : 'Viết bài mới'}
        </Text>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={editor.preview ? 'Soạn thảo' : 'Xem trước'}
          disabled={editor.loading || editor.busy || syncing}
          onPress={() => void perform(() => editor.setPreview(!editor.preview))}
          className='min-h-11 flex-row items-center gap-2 rounded-xl border border-secondary/50 px-3'
        >
          <Ionicons
            name={editor.preview ? 'create-outline' : 'eye-outline'}
            size={18}
            color='#FF9C01'
          />
          <Text className='text-sm text-secondary'>
            {editor.preview ? 'Soạn thảo' : 'Xem trước'}
          </Text>
        </Pressable>
      </View>
      <KeyboardAvoidingView
        className='flex-1'
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.ScrollView
          ref={scroll}
          contentContainerStyle={{
            flexGrow: 1,
            width: '100%',
            maxWidth: 880,
            alignSelf: 'center',
            padding: 20,
            paddingBottom: 56
          }}
          keyboardShouldPersistTaps='handled'
          keyboardDismissMode='on-drag'
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            {
              useNativeDriver: true
            }
          )}
        >
          {editor.loading ? <ActivityIndicator color='#FF9C01' /> : null}
          {editor.conflict ? (
            <View className='mb-5 gap-3 rounded-2xl border border-secondary/40 p-4'>
              <Text className='font-psemibold text-white'>
                Có thay đổi ở phiên khác
              </Text>
              <Text className='text-sm leading-6 text-gray-100'>
                Chọn bản đã lưu hoặc giữ bản đang soạn để tiếp tục chỉnh sửa.
              </Text>
              <PostConflictView
                server={editor.conflict.server}
                local={editor.conflict.local}
              />
              <PostButton
                title='Dùng bản đã lưu'
                disabled={syncing}
                onPress={() => editor.resolveConflict(false)}
              />
              <PostButton
                title='Giữ bản đang soạn'
                disabled={syncing}
                onPress={() => editor.resolveConflict(true)}
              />
            </View>
          ) : null}
          {error ? (
            <Text
              accessibilityRole='alert'
              className='mb-4 text-sm leading-6 text-red-300'
            >
              {error}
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
            <View onLayout={(event) => setFormTop(event.nativeEvent.layout.y)}>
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
              {!editor.loading ? (
                <RichPostEditor
                  ref={richEditor}
                  blocks={payload.body.blocks}
                  media={editor.draft.media}
                  disabled={editorDisabled}
                  scrollY={scrollY}
                  contentOffset={formTop}
                  onChange={(blocks) => editor.change({ body: { blocks } })}
                  onMedia={(afterId) =>
                    void perform(() => editor.chooseMedia(afterId))
                  }
                  onScrollRequest={scrollToCaret}
                />
              ) : null}
              <View className='my-5 flex-row items-center justify-between'>
                <Text className='text-sm text-white'>Nội dung có spoiler</Text>
                <Switch
                  value={payload.spoiler}
                  disabled={disabled}
                  onValueChange={(spoiler) => editor.change({ spoiler })}
                  trackColor={{ false: '#74748A', true: '#FF9C01' }}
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
              <PostTagPicker
                tags={editor.tags}
                groups={editor.groups}
                selected={payload.tagIds}
                disabled={disabled}
                onChange={(tagIds) => editor.change({ tagIds })}
              />
            </View>
          )}
          {editor.busy || syncing ? (
            <ActivityIndicator className='my-4' color='#FF9C01' />
          ) : null}
          <View className='mt-5 flex-row items-center gap-3'>
            <View className='flex-1'>
              <PostButton
                title='Lưu nháp'
                disabled={disabled}
                onPress={() => void perform(() => editor.save(false))}
              />
            </View>
            <View style={{ flex: 1.2 }}>
              <PostButton
                title='Gửi bài'
                primary
                disabled={disabled}
                onPress={() => void perform(() => editor.save(true))}
              />
            </View>
          </View>
        </Animated.ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
