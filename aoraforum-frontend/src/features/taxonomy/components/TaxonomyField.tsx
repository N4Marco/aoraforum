import type { TextInputProps } from 'react-native'
import { Text, TextInput, View } from 'react-native'

export default function TaxonomyField({
  label,
  ...props
}: TextInputProps & {
  label: string
}) {
  return (
    <View className='mb-5'>
      <Text className='mb-2 font-pmedium text-sm text-white'>{label}</Text>
      <TextInput
        placeholderTextColor='#74748A'
        className='rounded-2xl border border-black-200 bg-black-100 p-4 text-white'
        {...props}
      />
    </View>
  )
}
