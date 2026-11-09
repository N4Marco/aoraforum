import { useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import type { Category } from '@/types/taxonomy'
import { toSlug } from '@/utils/taxonomy'

export default function CategoryChoice({
  label,
  value,
  options,
  emptyLabel,
  disabled,
  onChange
}: {
  label: string
  value: string | null
  options: Pick<Category, 'id' | 'name'>[]
  emptyLabel: string
  disabled: boolean
  onChange: (id: string | null) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const selected = options.find((item) => item.id === value)
  const choices = [{ id: null, name: emptyLabel }, ...options].filter(
    (item) => !query.trim() || toSlug(item.name).includes(toSlug(query.trim()))
  )
  const select = (id: string | null) => {
    onChange(id)
    setExpanded(false)
    setQuery('')
  }

  return (
    <View className='mb-5'>
      <Text className='mb-2 font-pmedium text-sm text-white'>{label}</Text>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={label}
        accessibilityState={{ expanded, disabled }}
        disabled={disabled}
        onPress={() => {
          setExpanded(!expanded)
          setQuery('')
        }}
        className='min-h-14 flex-row items-center gap-3 rounded-2xl border border-black-200 bg-black-100 px-4'
      >
        <Text className='flex-1 text-sm text-white'>
          {selected?.name ?? emptyLabel}
        </Text>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={19}
          color='#CDCDE0'
        />
      </Pressable>
      {expanded && !disabled ? (
        <View className='mt-2 overflow-hidden rounded-2xl border border-black-200 bg-black-100'>
          <View className='flex-row items-center gap-2 border-b border-black-200 px-4'>
            <Ionicons name='search' size={18} color='#74748A' />
            <TextInput
              accessibilityLabel={`Tìm ${label.toLocaleLowerCase('vi')}`}
              placeholder={`Gõ để tìm ${label.toLocaleLowerCase('vi')}`}
              placeholderTextColor='#74748A'
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              className='min-h-12 flex-1 text-sm text-white'
            />
          </View>
          <ScrollView
            style={{ maxHeight: 200 }}
            nestedScrollEnabled
            keyboardShouldPersistTaps='handled'
          >
            {choices.map((item) => (
              <Pressable
                key={item.id ?? 'none'}
                accessibilityRole='radio'
                accessibilityState={{ checked: value === item.id, disabled }}
                disabled={disabled}
                onPress={() => select(item.id)}
                className='min-h-12 flex-row items-center gap-3 px-4 py-3'
              >
                <Ionicons
                  name={
                    value === item.id ? 'radio-button-on' : 'radio-button-off'
                  }
                  size={20}
                  color={value === item.id ? '#FF9C01' : '#74748A'}
                />
                <Text className='flex-1 text-sm text-white'>{item.name}</Text>
              </Pressable>
            ))}
            {!choices.length ? (
              <Text className='px-4 py-3 text-sm text-gray-100'>
                Không tìm thấy chuyên mục.
              </Text>
            ) : null}
          </ScrollView>
        </View>
      ) : null}
    </View>
  )
}
