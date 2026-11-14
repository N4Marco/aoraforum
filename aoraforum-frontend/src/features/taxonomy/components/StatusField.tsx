import { Switch, Text, View } from 'react-native'

import type { TaxonomyStatus } from '@/features/taxonomy/enums/TaxonomyStatus'

export default function StatusField({
  value,
  disabled,
  onChange
}: {
  value: TaxonomyStatus
  disabled: boolean
  onChange: (value: TaxonomyStatus) => void
}) {
  return (
    <View className='mb-5 flex-row items-center justify-between'>
      <View className='mr-4 flex-1'>
        <Text className='font-pmedium text-white'>Đang hoạt động</Text>
        <Text className='mt-1 text-xs leading-5 text-gray-100'>
          Mục lưu trữ vẫn hiển thị công khai nhưng không cho phép tương tác.
        </Text>
      </View>
      <Switch
        accessibilityLabel='Đang hoạt động'
        value={value === 'ACTIVE'}
        disabled={disabled}
        onValueChange={(active) => onChange(active ? 'ACTIVE' : 'ARCHIVED')}
        trackColor={{
          false: '#74748A',
          true: '#FF9C01'
        }}
      />
    </View>
  )
}
