import type { ComponentProps } from 'react'
import { Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

type TabIconProps = {
  icon: ComponentProps<typeof Ionicons>['name']
  color: string
  name: string
  focused: boolean
  size: number
}

export default function TabIcon({
  icon,
  color,
  name,
  focused,
  size
}: TabIconProps) {
  return (
    <View className='items-center justify-center gap-2'>
      <Ionicons name={icon} size={size} color={color} />
      <Text
        numberOfLines={1}
        className={`${focused ? 'font-semibold' : 'font-pregular'} text-xs`}
        style={{ width: '100%', color }}
      >
        {name}
      </Text>
    </View>
  )
}
