import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import type usePostDetail from '@/hooks/content/usePostDetail'
import PostButton from './PostButton'
import DeadlineText from '@/components/DeadlineText'

export default function PostRetentionPanel({
  detail,
  disabled
}: {
  detail: ReturnType<typeof usePostDetail>
  disabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const holds = detail.post?.retentionHolds ?? []
  return (
    <View className='mt-5 rounded-xl border border-black-200 p-4'>
      <Pressable
        accessibilityRole='button'
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
      >
        <Text className='font-psemibold text-sm text-white'>
          Bảo toàn dữ liệu{holds.length ? ` (${holds.length})` : ''}
        </Text>
      </Pressable>
      {open ? (
        <View className='mt-3 gap-3'>
          <Text className='text-xs leading-5 text-gray-100'>
            Giữ nội dung và media để xử lý vụ việc, kể cả khi bài đã bị xóa quá
            30 ngày.
          </Text>
          {holds.map((hold) => (
            <View key={hold.id} className='gap-2 rounded-lg bg-black-100 p-3'>
              <Text className='text-sm text-white'>{hold.reason}</Text>
              <Text className='text-xs text-gray-100'>
                {new Date(hold.createdAt).toLocaleString('vi-VN')}
              </Text>
              <DeadlineText
                expiresAt={hold.expiresAt}
                label='Bảo toàn dữ liệu'
              />
              <PostButton
                title='Giải phóng'
                disabled={disabled}
                onPress={() => detail.releaseHold(hold.id)}
              />
            </View>
          ))}
          <TextInput
            accessibilityLabel='Lý do bảo toàn'
            value={reason}
            onChangeText={setReason}
            placeholder='Lý do bảo toàn dữ liệu'
            placeholderTextColor='#74748A'
            editable={!disabled}
            multiline
            maxLength={1000}
            className='rounded-lg border border-black-200 p-3 text-white'
          />
          <PostButton
            title='Bảo toàn dữ liệu'
            disabled={
              disabled ||
              !reason.trim() ||
              holds.some((hold) => hold.reason === reason.trim())
            }
            onPress={() => detail.hold(reason)}
          />
        </View>
      ) : null}
    </View>
  )
}
