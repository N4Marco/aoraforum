import { Pressable, Switch, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export default function TaxonomyToolbar({
  tab,
  search,
  includeArchived,
  categoryCount,
  tagCount,
  disabled,
  loaded,
  onTabChange,
  onSearchChange,
  onArchivedChange,
  onCreate
}: {
  tab: 'categories' | 'tags'
  search: string
  includeArchived: boolean
  categoryCount: number
  tagCount: number
  disabled: boolean
  loaded: boolean
  onTabChange: (value: 'categories' | 'tags') => void
  onSearchChange: (value: string) => void
  onArchivedChange: (value: boolean) => void
  onCreate: () => void
}) {
  return (
    <View className='px-6 pb-4'>
      <View className='mb-4 flex-row gap-3'>
        {(['categories', 'tags'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole='tab'
            accessibilityState={{
              selected: tab === value,
              disabled
            }}
            disabled={disabled}
            onPress={() => onTabChange(value)}
            className={`flex-1 items-center rounded-xl px-3 py-3 ${tab === value ? 'bg-secondary' : 'bg-black-100'}`}
          >
            <Text
              className={`font-pmedium ${tab === value ? 'text-primary' : 'text-white'}`}
            >
              {value === 'categories'
                ? `Chuyên mục (${categoryCount})`
                : `Thẻ (${tagCount})`}
            </Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        accessibilityLabel='Tìm chuyên mục hoặc thẻ'
        placeholder='Tìm chuyên mục hoặc thẻ'
        placeholderTextColor='#74748A'
        value={search}
        editable={!disabled}
        onChangeText={onSearchChange}
        className='rounded-2xl border border-black-200 bg-black-100 px-4 py-3 text-white'
      />
      <View className='mt-3 flex-row items-center justify-between'>
        <Text className='text-sm text-gray-100'>Hiện cả mục lưu trữ</Text>
        <Switch
          accessibilityLabel='Hiện cả mục lưu trữ'
          value={includeArchived}
          disabled={disabled}
          onValueChange={onArchivedChange}
          trackColor={{
            false: '#74748A',
            true: '#FF9C01'
          }}
        />
      </View>
      <Pressable
        accessibilityRole='button'
        disabled={disabled || !loaded}
        onPress={onCreate}
        className={`mt-3 min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-secondary ${disabled || !loaded ? 'opacity-50' : ''}`}
      >
        <Ionicons name='add' size={22} color='#161622' />
        <Text className='font-psemibold text-primary'>
          {tab === 'categories' ? 'Tạo chuyên mục' : 'Tạo nhóm thẻ'}
        </Text>
      </Pressable>
    </View>
  )
}
