import { Pressable, Text } from 'react-native'

export default function PostButton({
  title,
  onPress,
  disabled = false,
  danger = false
}: {
  title: string
  onPress: () => void
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <Pressable
      accessibilityRole='button'
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 items-center justify-center rounded-xl border px-4 py-3 ${danger ? 'border-red-400/40' : 'border-secondary/50'} ${disabled ? 'opacity-40' : ''}`}
    >
      <Text
        className={`font-pmedium text-sm ${danger ? 'text-red-300' : 'text-secondary'}`}
      >
        {title}
      </Text>
    </Pressable>
  )
}
