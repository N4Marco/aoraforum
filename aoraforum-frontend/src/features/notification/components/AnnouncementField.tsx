import { Text, TextInput, View } from 'react-native'

export default function AnnouncementField({
  label,
  value,
  onChange,
  multiline = false,
  maxLength = 200,
  placeholder
}: {
  label: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  maxLength?: number
  placeholder?: string
}) {
  return (
    <View className='gap-2'>
      <Text className='text-sm text-gray-100'>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        multiline={multiline}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor='#74748A'
        textAlignVertical={multiline ? 'top' : 'center'}
        className={`rounded-xl border border-black-200 bg-black-100 px-4 py-3 text-sm leading-6 text-white ${multiline ? 'min-h-32' : 'min-h-12'}`}
      />
    </View>
  )
}
