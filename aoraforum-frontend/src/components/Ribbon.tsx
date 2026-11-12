import { Text, View } from 'react-native'

export default function Ribbon({
  label,
  color = '#b45309'
}: {
  label: string
  color?: string
}) {
  return (
    <View
      pointerEvents='none'
      className='absolute right-0 top-0 h-20 w-20 overflow-hidden'
    >
      <View
        className='absolute items-center justify-center'
        style={{
          backgroundColor: color,
          width: 120,
          height: 22,
          top: 18,
          right: -31,
          transform: [{ rotate: '45deg' }]
        }}
      >
        <Text className='font-psemibold text-[10px] text-white'>{label}</Text>
      </View>
    </View>
  )
}
