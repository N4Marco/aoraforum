import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'

interface AvatarProps {
  src?: string | null
  name: string
  size?: number
  onPress?: () => void
  disabled?: boolean
}

export default function Avatar({
  src,
  name,
  size = 88,
  onPress,
  disabled = false
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase('vi') ?? '?'
  const style = {
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.2),
    borderWidth: 1,
    borderColor: '#FF9C01'
  }

  const content =
    src && src !== failedSrc ? (
      <Image
        source={{ uri: src }}
        accessibilityLabel={`Ảnh đại diện của ${name}`}
        style={style}
        onError={() => setFailedSrc(src)}
      />
    ) : (
      <View
        accessibilityRole='image'
        accessibilityLabel={`Ảnh đại diện của ${name}`}
        className='items-center justify-center bg-secondary/10'
        style={style}
      >
        <Text
          className='font-pbold text-secondary'
          style={{ fontSize: Math.round(size * 0.4) }}
        >
          {initial}
        </Text>
      </View>
    )

  if (onPress) {
    return (
      <Pressable
        accessibilityRole='button'
        accessibilityLabel='Tùy chọn ảnh đại diện'
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
      >
        {content}
      </Pressable>
    )
  }

  return content
}
