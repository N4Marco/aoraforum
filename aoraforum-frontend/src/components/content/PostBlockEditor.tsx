import { Pressable, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import type { PostBlock, PostMedia } from '@/types/post'
import PostBodyView from './PostBodyView'

const labels: Record<PostBlock['type'], string> = {
  text: 'Đoạn văn',
  heading: 'Tiêu đề',
  quote: 'Trích dẫn',
  bullet: 'Danh sách',
  link: 'Liên kết',
  image: 'Ảnh',
  video: 'Video'
}

export default function PostBlockEditor({
  block,
  media,
  index,
  count,
  disabled,
  onChange,
  onMove,
  onRemove
}: {
  block: PostBlock
  media: Record<string, PostMedia>
  index: number
  count: number
  disabled: boolean
  onChange: (patch: Partial<PostBlock>) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
}) {
  const attachment = block.type === 'image' || block.type === 'video'
  let minHeight = 110
  if (attachment) {
    minHeight = 48
  } else if (block.type === 'heading') {
    minHeight = 56
  }

  return (
    <View className='mb-3 rounded-2xl border border-black-200 bg-black-100 p-3'>
      <View className='mb-2 flex-row items-center'>
        <Text className='flex-1 text-xs text-gray-100'>
          {labels[block.type]}
        </Text>
        {!attachment
          ? (['bold', 'italic'] as const).map((style) => (
              <Pressable
                key={style}
                accessibilityRole='button'
                accessibilityLabel={style === 'bold' ? 'In đậm' : 'In nghiêng'}
                disabled={disabled}
                onPress={() => onChange({ [style]: !block[style] })}
                className={`mr-1 h-9 w-9 items-center justify-center rounded-lg ${block[style] ? 'bg-secondary/20' : ''}`}
              >
                <Text
                  style={{
                    fontWeight: style === 'bold' ? '700' : '400',
                    fontStyle: style === 'italic' ? 'italic' : 'normal'
                  }}
                  className='text-white'
                >
                  {style === 'bold' ? 'B' : 'I'}
                </Text>
              </Pressable>
            ))
          : null}
        {([-1, 1] as const).map((direction) => (
          <Pressable
            key={direction}
            accessibilityRole='button'
            accessibilityLabel={
              direction === -1 ? 'Đưa đoạn lên' : 'Đưa đoạn xuống'
            }
            disabled={
              disabled || (direction === -1 ? index === 0 : index === count - 1)
            }
            onPress={() => onMove(direction)}
            className='h-9 w-9 items-center justify-center'
          >
            <Ionicons
              name={direction === -1 ? 'arrow-up' : 'arrow-down'}
              size={17}
              color='#74748A'
            />
          </Pressable>
        ))}
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Xóa đoạn'
          disabled={disabled}
          onPress={onRemove}
          className='h-9 w-9 items-center justify-center'
        >
          <Ionicons name='close' size={22} color='#FCA5A5' />
        </Pressable>
      </View>
      {attachment ? <PostBodyView blocks={[block]} media={media} /> : null}
      <TextInput
        accessibilityLabel={attachment ? 'Chú thích media' : labels[block.type]}
        value={block.text}
        onChangeText={(text) => onChange({ text })}
        editable={!disabled}
        multiline
        textAlignVertical='top'
        placeholder={attachment ? 'Thêm chú thích...' : 'Nhập nội dung...'}
        placeholderTextColor='#74748A'
        maxLength={100000}
        style={{
          minHeight,
          fontSize: block.type === 'heading' ? 20 : 16,
          fontWeight: block.bold ? '700' : '400',
          fontStyle: block.italic ? 'italic' : 'normal'
        }}
        className='p-2 leading-6 text-white'
      />
      {block.type === 'link' ? (
        <TextInput
          accessibilityLabel='Địa chỉ liên kết'
          value={block.url ?? ''}
          onChangeText={(url) => onChange({ url })}
          editable={!disabled}
          placeholder='https://'
          placeholderTextColor='#74748A'
          autoCapitalize='none'
          autoCorrect={false}
          className='border-t border-black-200 p-3 text-blue-300'
        />
      ) : null}
    </View>
  )
}
