import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import type { TextStyle } from 'react-native'

import PreviewImage from '@/shared/ui/PreviewImage'
import type { PostBlock } from '@/features/content/dto/PostBlock'
import type { PostDraftMedia } from '@/features/content/model/types'
import type { PostTextSpan } from '@/features/content/dto/PostTextSpan'
import PostVideo from '@/features/content/components/PostVideo'

function linkUrl(value?: string | null) {
  return value && /^https?:\/\//i.test(value) ? value : null
}

function orderedNumber(blocks: PostBlock[], index: number) {
  let start = index
  while (start > 0 && blocks[start - 1].type === 'ordered') {
    start--
  }

  return index - start + 1
}

function textSpans(block: PostBlock): PostTextSpan[] {
  if (block.spans?.length) {
    return block.spans
  }

  return [
    {
      text: block.text || (block.type === 'link' ? (block.url ?? '') : ''),
      bold: block.bold,
      italic: block.italic,
      underline: false,
      strike: false,
      url: block.type === 'link' ? block.url : null
    }
  ]
}

function emptyParagraph(block: PostBlock) {
  return (
    block.type === 'text' && textSpans(block).every((span) => !span.text.trim())
  )
}

function spanStyle(span: PostTextSpan, heading: boolean): TextStyle {
  const underline = span.underline || !!linkUrl(span.url)
  let textDecorationLine: TextStyle['textDecorationLine'] = 'none'
  if (underline && span.strike) {
    textDecorationLine = 'underline line-through'
  } else if (underline) {
    textDecorationLine = 'underline'
  } else if (span.strike) {
    textDecorationLine = 'line-through'
  }

  const color =
    span.color && /^#[a-fA-F0-9]{6}$/.test(span.color) ? span.color : undefined
  const fontSize =
    span.fontSize && span.fontSize >= 12 && span.fontSize <= 32
      ? span.fontSize
      : undefined

  return {
    color: color ?? (linkUrl(span.url) ? '#60a5fa' : undefined),
    fontSize,
    lineHeight: fontSize ? fontSize * (heading ? 1.4 : 1.7) : undefined,
    fontWeight: span.bold ? '700' : undefined,
    fontStyle: span.italic ? 'italic' : undefined,
    textDecorationLine
  }
}

function PostText({ block, list }: { block: PostBlock; list: boolean }) {
  const heading = block.type === 'heading'
  const level = Math.max(1, Math.min(3, block.level ?? 2))
  const fontSize = heading ? [28, 23, 20][level - 1] : 16

  return (
    <Text
      selectable
      accessibilityRole={heading ? 'header' : 'text'}
      style={{
        flex: list ? 1 : undefined,
        minHeight: fontSize * (heading ? 1.4 : 1.7),
        fontSize,
        lineHeight: fontSize * (heading ? 1.4 : 1.7),
        fontWeight: heading ? '700' : '400',
        color: block.type === 'quote' ? '#CDCDE0' : '#EEEEF5',
        textAlign: block.align ?? 'left'
      }}
    >
      {textSpans(block).map((span, index) => {
        const url = linkUrl(span.url)

        return (
          <Text
            key={index}
            accessibilityRole={url ? 'link' : undefined}
            style={spanStyle(span, heading)}
            onPress={url ? () => void Linking.openURL(url) : undefined}
          >
            {span.text}
          </Text>
        )
      })}
    </Text>
  )
}

function PostImage({
  attachment,
  caption,
  blurred = false
}: {
  attachment: PostDraftMedia
  caption: string
  blurred?: boolean
}) {
  const [ratio, setRatio] = useState(16 / 9)
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <Text className='py-6 text-center text-gray-100'>
        Ảnh không còn khả dụng.
      </Text>
    )
  }

  return (
    <PreviewImage
      source={{ uri: attachment.url }}
      accessibilityLabel={caption || 'Ảnh bài viết'}
      style={{ width: '100%', aspectRatio: ratio, borderRadius: 12 }}
      resizeMode='contain'
      blurRadius={blurred ? 24 : 0}
      onLoad={({ nativeEvent }) => {
        const { width, height } = nativeEvent.source
        if (width > 0 && height > 0) {
          setRatio(width / height)
        }
      }}
      onError={() => setFailed(true)}
    />
  )
}

export default function PostBodyView({
  blocks,
  media,
  spoiler = false
}: {
  blocks: PostBlock[]
  media: Record<string, PostDraftMedia>
  spoiler?: boolean
}) {
  let start = 0
  let end = blocks.length
  while (start < end && emptyParagraph(blocks[start])) {
    start++
  }
  while (end > start && emptyParagraph(blocks[end - 1])) {
    end--
  }
  const content = blocks.slice(start, end)

  return (
    <View>
      {content.map((block, index) => {
        if (block.type === 'divider') {
          return (
            <View
              key={block.id}
              style={{
                height: 1,
                width: '75%',
                marginTop: index === 0 ? 0 : 28,
                marginBottom: 28,
                alignSelf: 'center',
                backgroundColor: '#454559'
              }}
            />
          )
        }

        if (['image', 'video', 'youtube'].includes(block.type)) {
          const attachment = block.mediaId ? media[block.mediaId] : undefined
          const width = Math.max(25, Math.min(100, block.width ?? 100))
          let alignSelf: 'flex-start' | 'center' | 'flex-end' = 'flex-start'
          if (block.align === 'center') {
            alignSelf = 'center'
          } else if (block.align === 'right') {
            alignSelf = 'flex-end'
          }

          let visual = (
            <PostVideo
              attachment={attachment}
              url={block.url}
              title={block.text}
              blurred={spoiler}
            />
          )
          if (block.type === 'image') {
            visual = attachment ? (
              <PostImage
                key={attachment.url}
                attachment={attachment}
                caption={block.text}
                blurred={spoiler}
              />
            ) : (
              <Text className='py-6 text-center text-gray-100'>
                Ảnh không còn khả dụng.
              </Text>
            )
          }

          return (
            <View
              key={block.id}
              style={{ marginTop: index === 0 ? 0 : 24, marginBottom: 24 }}
            >
              <View style={{ width: `${width}%`, alignSelf }}>{visual}</View>
              {block.text ? (
                <Text className='mt-2 text-center text-[13px] text-gray-100'>
                  {spoiler ? 'Spoiler' : block.text}
                </Text>
              ) : null}
            </View>
          )
        }

        const list = block.type === 'bullet' || block.type === 'ordered'
        const continuesList = list && content[index + 1]?.type === block.type
        const quote = block.type === 'quote'
        const heading = block.type === 'heading'
        let marginTop = 0
        if (heading && index > 0) {
          marginTop = 28
        } else if (quote && index > 0) {
          marginTop = 16
        }

        let paddingLeft = 0
        if (list) {
          paddingLeft = 6
        } else if (quote) {
          paddingLeft = 18
        }

        return (
          <View
            key={block.id}
            style={{
              flexDirection: list ? 'row' : 'column',
              marginTop,
              marginBottom: continuesList ? 10 : 16,
              paddingLeft,
              paddingVertical: quote ? 6 : 0,
              borderLeftWidth: quote ? 3 : 0,
              borderLeftColor: '#FF9C01'
            }}
          >
            {list ? (
              <Text
                style={{
                  width: 20,
                  fontSize: 16,
                  lineHeight: 27.2,
                  color: '#EEEEF5'
                }}
              >
                {block.type === 'bullet'
                  ? '•'
                  : `${orderedNumber(content, index)}.`}
              </Text>
            ) : null}
            {spoiler ? (
              <Text className='text-sm text-red-500'>Spoiler</Text>
            ) : (
              <PostText block={block} list={list} />
            )}
          </View>
        )
      })}
    </View>
  )
}
