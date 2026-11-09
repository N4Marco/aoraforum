import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import * as WebBrowser from 'expo-web-browser'
import { Ionicons } from '@expo/vector-icons'

import PreviewImage from '@/components/PreviewImage'
import type { PostBlock, PostMedia } from '@/types/post'

export default function PostBodyView({
  blocks,
  media,
  spoiler = false
}: {
  blocks: PostBlock[]
  media: Record<string, PostMedia>
  spoiler?: boolean
}) {
  const [revealed, setRevealed] = useState(!spoiler)

  if (spoiler && !revealed) {
    return (
      <Pressable
        accessibilityRole='button'
        onPress={() => setRevealed(true)}
        className='my-4 items-center rounded-2xl bg-black-200 p-8'
      >
        <Ionicons name='eye-off-outline' size={30} color='#CDCDE0' />
        <Text className='mt-3 text-center text-sm text-gray-100'>
          Nội dung có spoiler. Nhấn để xem.
        </Text>
      </Pressable>
    )
  }

  return (
    <View className='gap-4'>
      {blocks.map((block) => {
        const attachment = block.mediaId ? media[block.mediaId] : undefined
        if (block.type === 'image') {
          return attachment ? (
            <View key={block.id}>
              <PreviewImage
                source={{ uri: attachment.url }}
                accessibilityLabel={block.text || 'Ảnh bài viết'}
                style={{ width: '100%', height: 240, borderRadius: 12 }}
                resizeMode='cover'
              />
              {block.text ? (
                <Text className='mt-2 text-center text-xs text-gray-100'>
                  {block.text}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text key={block.id} className='text-gray-100'>
              Ảnh không còn khả dụng.
            </Text>
          )
        }

        if (block.type === 'video') {
          return (
            <Pressable
              key={block.id}
              accessibilityRole='button'
              disabled={!attachment || attachment.pending}
              onPress={() => {
                if (attachment) {
                  void WebBrowser.openBrowserAsync(attachment.url)
                }
              }}
              className='flex-row items-center gap-3 rounded-2xl bg-black-200 p-5'
            >
              <Ionicons name='play-circle-outline' size={36} color='#FF9C01' />
              <Text className='flex-1 text-sm text-white'>
                {attachment?.pending
                  ? 'Video đã chọn, chờ tải lên'
                  : block.text || 'Xem video'}
              </Text>
            </Pressable>
          )
        }

        const link =
          block.type === 'link' && /^https?:\/\//.test(block.url ?? '')
            ? block.url
            : null

        return (
          <View
            key={block.id}
            className={
              block.type === 'quote' ? 'border-l-2 border-secondary pl-4' : ''
            }
          >
            <Text
              selectable
              accessibilityRole={block.type === 'heading' ? 'header' : 'text'}
              style={{
                fontSize: block.type === 'heading' ? 22 : 16,
                lineHeight: block.type === 'heading' ? 31 : 26,
                fontWeight:
                  block.bold || block.type === 'heading' ? '700' : '400',
                fontStyle: block.italic ? 'italic' : 'normal'
              }}
              className={block.type === 'link' ? 'text-blue-300' : 'text-white'}
              onPress={link ? () => void Linking.openURL(link) : undefined}
            >
              {block.type === 'bullet' ? '• ' : ''}
              {block.text || (block.type === 'link' ? block.url : '')}
            </Text>
          </View>
        )
      })}
    </View>
  )
}
