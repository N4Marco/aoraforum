import { Pressable, Text, View } from 'react-native'
import { severityLabels } from '@/features/moderation/constants/moderation'

const colors: Record<string, string> = {
  LOW: '#2563EB',
  MEDIUM: '#A16207',
  HIGH: '#C2410C',
  CRITICAL: '#B91C1C',
  MANUAL_REVIEW: '#7E22CE'
}

export default function SeverityBadge({ value }: { value: string }) {
  return (
    <View
      className='self-start rounded-md px-2.5 py-1'
      style={{ backgroundColor: colors[value] ?? '#475569' }}
    >
      <Text className='font-psemibold text-xs text-white'>
        {severityLabels[value] ?? value}
      </Text>
    </View>
  )
}

export function SeverityChoices({
  value,
  onChange,
  disabled
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  return (
    <View className='flex-row flex-wrap gap-2'>
      {Object.keys(severityLabels).map((key) => (
        <Pressable
          key={key}
          accessibilityRole='radio'
          accessibilityState={{ checked: value === key }}
          disabled={disabled}
          onPress={() => onChange(key)}
          className={`rounded-lg border-2 p-1 ${value === key ? 'border-secondary' : 'border-transparent'}`}
          style={{ opacity: disabled ? 0.4 : value === key ? 1 : 0.7 }}
        >
          <SeverityBadge value={key} />
        </Pressable>
      ))}
    </View>
  )
}
