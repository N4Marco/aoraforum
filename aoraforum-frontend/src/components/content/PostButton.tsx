import { Pressable, Text } from 'react-native'

export default function PostButton({
  title,
  onPress,
  disabled = false,
  danger = false,
  primary = false
}: {
  title: string
  onPress: () => void
  disabled?: boolean
  danger?: boolean
  primary?: boolean
}) {
  let buttonColors = 'border-secondary/50'
  let textColor = 'text-secondary'
  if (danger) {
    buttonColors = 'border-red-400/40'
    textColor = 'text-red-300'
  } else if (primary) {
    buttonColors = 'border-secondary bg-secondary'
    textColor = 'text-primary'
  }

  return (
    <Pressable
      accessibilityRole='button'
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 items-center justify-center rounded-xl border px-4 py-3 ${buttonColors} ${disabled ? 'opacity-40' : ''}`}
    >
      <Text
        className={`text-sm ${primary ? 'font-psemibold' : 'font-pmedium'} ${textColor}`}
      >
        {title}
      </Text>
    </Pressable>
  )
}
