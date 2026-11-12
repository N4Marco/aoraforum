import { Pressable, Text, View } from 'react-native'

export default function ModerationChoices({
  options,
  value,
  onChange,
  disabled = false
}: {
  options: Record<string, string>
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  return (
    <View className='flex-row flex-wrap gap-2'>
      {Object.entries(options).map(([key, label]) => (
        <Pressable
          key={key}
          accessibilityRole='radio'
          accessibilityState={{ checked: value === key }}
          disabled={disabled}
          onPress={() => onChange(key)}
          className={`rounded-xl border px-3 py-3 ${value === key ? 'border-secondary bg-secondary/10' : 'border-black-200 bg-black-100'}`}
        >
          <Text
            className={`text-xs ${value === key ? 'text-secondary' : 'text-gray-100'}`}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
