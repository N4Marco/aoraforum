import { useState, type ComponentProps } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
  useWindowDimensions
} from 'react-native'
import * as Linking from 'expo-linking'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'

import { useAuthStore } from '@/features/auth/model/authStore'
import usePostDetail from '@/features/content/hooks/usePostDetail'

export default function PostMenu({ id }: { id: string }) {
  const [visible, setVisible] = useState(false)

  return (
    <>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel='Tùy chọn bài viết'
        onPress={() => setVisible(true)}
        className='h-11 w-11 items-center justify-center'
      >
        <Ionicons name='ellipsis-vertical' size={21} color='#CDCDE0' />
      </Pressable>
      {visible ? (
        <PostMenuSheet id={id} onClose={() => setVisible(false)} />
      ) : null}
    </>
  )
}

function PostMenuSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const detail = usePostDetail(id)
  const post = detail.post
  const actor = useAuthStore((state) => state.user?.id)
  const isOwner = !!actor && actor === post?.author.id
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const revision = post?.publishedRevision ?? post?.pendingRevision

  const open = (
    pathname: '/post' | '/post-editor' | '/post-manage' | '/post-history'
  ) => {
    onClose()
    detail.router.push({ pathname, params: { id } })
  }
  const share = async () => {
    onClose()
    try {
      const url = Linking.createURL('/post', { queryParams: { id } })
      await Share.share({
        message: `${revision?.title ?? 'Bài viết'}\n${url}`
      })
    } catch {
      Toast.show({ type: 'error', text1: 'Chưa chia sẻ được bài viết.' })
    }
  }

  return (
    <Modal visible transparent animationType='slide' onRequestClose={onClose}>
      <View className='flex-1 justify-end bg-black/60'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Đóng tùy chọn bài viết'
          className='absolute inset-0'
          onPress={onClose}
        />
        <ScrollView
          className='rounded-t-3xl border border-black-200 bg-primary p-5'
          style={{ maxHeight: height * 0.8, flexGrow: 0 }}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        >
          {detail.loading ? (
            <ActivityIndicator color='#FF9C01' className='py-3' />
          ) : null}
          {detail.error ? (
            <View className='gap-2 py-3'>
              <Text accessibilityRole='alert' className='text-sm text-red-300'>
                {detail.error}
              </Text>
              <Pressable
                accessibilityRole='button'
                onPress={() => void detail.load()}
                className='py-2'
              >
                <Text className='text-sm text-secondary'>Thử lại</Text>
              </Pressable>
            </View>
          ) : null}
          {post ? (
            <>
              <MenuAction
                title='Xem bài viết'
                icon='document-text-outline'
                onPress={() => open('/post')}
              />
              {post.canEdit ? (
                <MenuAction
                  title='Chỉnh sửa bài viết'
                  icon='pencil-outline'
                  onPress={() => open('/post-editor')}
                />
              ) : null}
              {isOwner && post.pendingRevision ? (
                <MenuAction
                  title={
                    post.pendingRevision.status === 'REVIEWING'
                      ? 'Xem bản đang chờ duyệt'
                      : 'Xem bản đang chỉnh sửa'
                  }
                  icon='documents-outline'
                  onPress={() => open('/post-manage')}
                />
              ) : null}
              {post.hasRevisions ? (
                <MenuAction
                  title='Các bản sửa đã duyệt'
                  icon='time-outline'
                  onPress={() => open('/post-history')}
                />
              ) : null}
              {post.publishedRevision ? (
                <MenuAction
                  title='Chia sẻ bài viết'
                  icon='share-social-outline'
                  onPress={() => void share()}
                />
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  )
}

function MenuAction({
  title,
  icon,
  onPress
}: {
  title: string
  icon: ComponentProps<typeof Ionicons>['name']
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole='button'
      onPress={onPress}
      className='flex-row items-center gap-3 rounded-xl px-3 py-4 active:bg-black-100'
    >
      <Ionicons name={icon} size={22} color='#CDCDE0' />
      <Text className='flex-1 font-pmedium text-sm text-white'>{title}</Text>
    </Pressable>
  )
}
