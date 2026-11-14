import type { ComponentProps } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { Pressable, Text } from 'react-native'

export default function ActionButton({
  title,
  onPress,
  disabled = false,
  danger = false,
  primary = false,
  icon
}: {
  title: string
  onPress: () => void
  disabled?: boolean
  danger?: boolean
  primary?: boolean
  icon?: ComponentProps<typeof Ionicons>['name']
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
      className={`min-h-12 flex-row gap-2 items-center justify-center rounded-xl border px-4 py-3 ${buttonColors} ${disabled ? 'opacity-40' : ''}`}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={18}
          color={danger ? '#fca5a5' : primary ? '#13131a' : '#ff9c01'}
        />
      ) : null}
      <Text
        className={`text-sm ${primary ? 'font-psemibold' : 'font-pmedium'} ${textColor}`}
      >
        {title}
      </Text>
    </Pressable>
  )
}
