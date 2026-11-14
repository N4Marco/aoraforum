import type { ComponentProps } from 'react'
import { Pressable, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export default function RichEditorTool({
  label,
  accessibilityLabel,
  icon,
  active,
  disabled,
  onPress
}: {
  label: string
  accessibilityLabel?: string
  icon?: ComponentProps<typeof Ionicons>['name']
  active?: boolean
  disabled: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-10 min-w-10 items-center justify-center rounded-lg border px-3 ${active ? 'border-secondary/50 bg-secondary/15' : 'border-transparent'} ${disabled ? 'opacity-40' : ''}`}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={19}
          color={active ? '#FF9C01' : '#CDCDE0'}
        />
      ) : (
        <Text
          className={`font-psemibold text-sm ${active ? 'text-secondary' : 'text-gray-100'}`}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
}
