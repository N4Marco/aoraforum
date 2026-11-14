import { useState } from 'react'
import { Text, View } from 'react-native'

export default function PostTagRow({
  tags
}: {
  tags: { id: string; name: string }[]
}) {
  const [width, setWidth] = useState(0)
  const [widths, setWidths] = useState<Record<string, number>>({})
  const [ellipsisWidth, setEllipsisWidth] = useState(0)
  let used = 0
  let count = 0

  for (const [index, tag] of tags.entries()) {
    const tagWidth = widths[tag.id]
    const next = used + (index ? 6 : 0) + (tagWidth ?? 0)
    const reserved = index < tags.length - 1 ? ellipsisWidth + 6 : 0
    if (!tagWidth || next + reserved > width) {
      break
    }

    used = next
    count++
  }

  if (!tags.length) {
    return null
  }

  return (
    <View
      className='mt-3 overflow-hidden'
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View
        pointerEvents='none'
        accessibilityElementsHidden
        importantForAccessibility='no-hide-descendants'
        className='absolute flex-row gap-1.5 opacity-0'
      >
        {tags.map((tag) => (
          <View
            key={tag.id}
            className='shrink-0 rounded-full bg-black-100 px-3 py-1'
            onLayout={(event) => {
              const measured = event.nativeEvent.layout.width
              setWidths((current) =>
                current[tag.id] === measured
                  ? current
                  : { ...current, [tag.id]: measured }
              )
            }}
          >
            <Text numberOfLines={1} className='text-xs text-gray-100'>
              #{tag.name}
            </Text>
          </View>
        ))}
        <Text
          className='text-xs text-gray-100'
          onLayout={(event) => setEllipsisWidth(event.nativeEvent.layout.width)}
        >
          ...
        </Text>
      </View>
      <View className='flex-row items-center gap-1.5'>
        {tags.slice(0, count).map((tag) => (
          <View key={tag.id} className='rounded-full bg-black-100 px-3 py-1'>
            <Text numberOfLines={1} className='text-xs text-gray-100'>
              #{tag.name}
            </Text>
          </View>
        ))}
        {count < tags.length ? (
          <Text
            accessibilityLabel='Còn thẻ khác'
            className='py-1 text-xs text-gray-100'
          >
            ...
          </Text>
        ) : null}
      </View>
    </View>
  )
}
