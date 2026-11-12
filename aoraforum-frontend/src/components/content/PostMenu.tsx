import { useState } from 'react'
import type { ComponentProps } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import ConfirmationModal from '@/components/ConfirmationModal'
import usePostDetail from '@/hooks/content/usePostDetail'

export default function PostMenu({
  id,
  onUpdated
}: {
  id: string
  onUpdated?: () => void
}) {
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
        <PostMenuSheet
          id={id}
          onClose={() => setVisible(false)}
          onUpdated={onUpdated}
        />
      ) : null}
    </>
  )
}

function PostMenuSheet({
  id,
  onClose,
  onUpdated
}: {
  id: string
  onClose: () => void
  onUpdated?: () => void
}) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const detail = usePostDetail(id, false, () => {
    onClose()
    onUpdated?.()
  })
  const post = detail.post

  return (
    <>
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
            <Pressable
              accessibilityRole='button'
              onPress={() => {
                onClose()
                router.push({ pathname: '/post-history', params: { id } })
              }}
              className='flex-row items-center gap-3 py-4'
            >
              <Ionicons name='time-outline' size={22} color='#CDCDE0' />
              <Text className='font-pmedium text-sm text-white'>
                Các bản sửa đã duyệt
              </Text>
            </Pressable>
            {detail.loading ? (
              <ActivityIndicator color='#FF9C01' className='py-3' />
            ) : null}
            {detail.error ? (
              <View className='gap-2 py-3'>
                <Text
                  accessibilityRole='alert'
                  className='text-sm text-red-300'
                >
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
            {post?.canManage ? (
              <View className='mt-2 border-t border-black-200 pt-4'>
                <Text
                  accessibilityRole='header'
                  className='mb-2 font-psemibold text-xs text-gray-100'
                >
                  Chức năng quản trị
                </Text>
                {post.canFeature ? (
                  <MenuAction
                    title={
                      post.featuredInCategory
                        ? 'Gỡ nổi bật chuyên mục'
                        : 'Đánh dấu nổi bật chuyên mục'
                    }
                    icon='star-outline'
                    onPress={() => detail.feature('category')}
                  />
                ) : null}
                {post.canFeatureHome ? (
                  <MenuAction
                    title={
                      post.featuredHome
                        ? 'Gỡ nổi bật trang chủ'
                        : 'Đánh dấu nổi bật trang chủ'
                    }
                    icon='home-outline'
                    onPress={() => detail.feature('home')}
                  />
                ) : null}
                {post.canLock ? (
                  <MenuAction
                    title='Khóa tương tác'
                    icon='lock-closed-outline'
                    onPress={() => detail.mutate('lock')}
                  />
                ) : null}
                {post.canUnlock ? (
                  <MenuAction
                    title='Mở khóa tương tác'
                    icon='lock-open-outline'
                    onPress={() => detail.mutate('unlock')}
                  />
                ) : null}
                {post.canRestore ? (
                  <MenuAction
                    title='Khôi phục bài viết'
                    icon='refresh-outline'
                    onPress={() => detail.mutate('restore')}
                  />
                ) : null}
                {post.canDelete ? (
                  <MenuAction
                    title='Xóa bài viết'
                    icon='trash-outline'
                    danger
                    onPress={() => detail.mutate('delete')}
                  />
                ) : null}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
      <ConfirmationModal {...detail.confirmationProps} />
    </>
  )
}

function MenuAction({
  title,
  icon,
  onPress,
  danger = false
}: {
  title: string
  icon: ComponentProps<typeof Ionicons>['name']
  onPress: () => void
  danger?: boolean
}) {
  return (
    <Pressable
      accessibilityRole='button'
      onPress={onPress}
      className='flex-row items-center gap-3 py-4'
    >
      <Ionicons name={icon} size={22} color={danger ? '#FCA5A5' : '#CDCDE0'} />
      <Text
        className={`font-pmedium text-sm ${danger ? 'text-red-300' : 'text-white'}`}
      >
        {title}
      </Text>
    </Pressable>
  )
}
