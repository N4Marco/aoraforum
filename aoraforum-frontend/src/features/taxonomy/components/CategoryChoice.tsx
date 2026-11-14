import { useState } from 'react'
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import { toSlug } from '@/features/taxonomy/lib/taxonomy'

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
  options: Pick<CategoryResponse, 'id' | 'name'>[]
  emptyLabel: string
  disabled: boolean
  onChange: (id: string | null) => void
}) {
  const insets = useSafeAreaInsets()
  const [visible, setVisible] = useState(false)
  const [query, setQuery] = useState('')
  const selected = options.find((item) => item.id === value)
  const search = toSlug(query.trim())
  const choices = [{ id: null, name: emptyLabel }, ...options].filter(
    (item) => !search || toSlug(item.name).includes(search)
  )

  const close = () => {
    setVisible(false)
    setQuery('')
  }

  const select = (id: string | null) => {
    onChange(id)
    close()
  }

  return (
    <View className='mb-5'>
      <Text className='mb-2 font-pmedium text-sm text-white'>{label}</Text>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={label}
        accessibilityState={{ expanded: visible, disabled }}
        disabled={disabled}
        onPress={() => setVisible(true)}
        className='min-h-14 flex-row items-center gap-3 rounded-2xl border border-black-200 bg-black-100 px-4'
      >
        <Text numberOfLines={1} className='flex-1 text-sm text-white'>
          {selected?.name ?? emptyLabel}
        </Text>
        <Ionicons name='chevron-down' size={19} color='#CDCDE0' />
      </Pressable>

      <Modal
        transparent
        visible={visible && !disabled}
        animationType='slide'
        onRequestClose={close}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className='flex-1 justify-end bg-black/60'
        >
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={`Đóng chọn ${label.toLocaleLowerCase('vi')}`}
            onPress={close}
            className='absolute inset-0'
          />
          <View
            accessibilityViewIsModal
            style={{
              height: '72%',
              maxHeight: 640,
              paddingBottom: insets.bottom
            }}
            className='rounded-t-3xl border border-black-200 bg-primary px-5 pt-4'
          >
            <View className='mb-3 flex-row items-center justify-between'>
              <Text
                accessibilityRole='header'
                className='font-psemibold text-lg text-white'
              >
                {label}
              </Text>
              <Pressable
                accessibilityRole='button'
                accessibilityLabel='Đóng'
                onPress={close}
                className='h-10 w-10 items-center justify-center'
              >
                <Ionicons name='close' size={24} color='#CDCDE0' />
              </Pressable>
            </View>
            <View className='mb-3 flex-row items-center gap-2 rounded-xl border border-black-200 bg-black-100 px-4'>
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
            <FlatList
              data={choices}
              style={{ flex: 1 }}
              keyExtractor={(item) => item.id ?? 'none'}
              keyboardShouldPersistTaps='handled'
              keyboardDismissMode='on-drag'
              bounces={false}
              overScrollMode='never'
              initialNumToRender={12}
              windowSize={5}
              contentContainerStyle={{ paddingBottom: 16 }}
              ListEmptyComponent={
                <Text className='px-2 py-6 text-center text-sm text-gray-100'>
                  Không tìm thấy chuyên mục.
                </Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole='radio'
                  accessibilityState={{ checked: value === item.id }}
                  onPress={() => select(item.id)}
                  className='min-h-12 flex-row items-center gap-3 border-b border-black-200 px-2 py-3'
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
              )}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}
