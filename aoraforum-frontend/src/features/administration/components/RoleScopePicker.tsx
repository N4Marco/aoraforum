import { useState } from 'react'
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import ActionButton from '@/shared/ui/ActionButton'
import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import { toSlug } from '@/features/taxonomy/lib/taxonomy'

export default function RoleScopePicker({
  categories,
  value,
  disabled,
  onChange
}: {
  categories: CategoryResponse[]
  value: string[]
  disabled: boolean
  onChange: (ids: string[]) => void
}) {
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = categories.filter((item) => value.includes(item.id))
  const choices = categories.filter((item) =>
    toSlug(item.name).includes(toSlug(query))
  )
  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((item) => item !== id) : [...value, id]
    )
  const close = () => {
    setOpen(false)
    setQuery('')
  }

  return (
    <>
      <Pressable
        accessibilityRole='button'
        disabled={disabled}
        onPress={() => setOpen(true)}
        className='flex-row items-center gap-3 rounded-xl border border-black-200 bg-black-100 p-4'
      >
        <Ionicons name='folder-outline' size={21} color='#FF9C01' />
        <Text className='flex-1 text-sm text-white'>
          Chọn chuyên mục ({value.length})
        </Text>
        <Ionicons name='chevron-down' size={19} color='#CDCDE0' />
      </Pressable>
      {selected.length ? (
        <Text className='text-xs leading-5 text-gray-100'>
          {selected.map((item) => item.name).join(', ')}
        </Text>
      ) : null}
      <Modal
        visible={open && !disabled}
        transparent
        animationType='slide'
        onRequestClose={close}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className='flex-1 justify-end bg-black/60'
        >
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Đóng chọn chuyên mục'
            onPress={close}
            className='absolute inset-0'
          />
          <View
            className='rounded-t-3xl border border-black-200 bg-primary p-4'
            style={{ height: '80%', paddingBottom: insets.bottom + 16 }}
          >
            <View className='mb-3 flex-row items-center justify-between'>
              <Text className='font-psemibold text-lg text-white'>
                Chọn chuyên mục ({value.length})
              </Text>
              <Pressable
                accessibilityRole='button'
                accessibilityLabel='Đóng'
                onPress={close}
                className='h-11 w-11 items-center justify-center'
              >
                <Ionicons name='close' size={24} color='#CDCDE0' />
              </Pressable>
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder='Tìm chuyên mục'
              placeholderTextColor='#74748A'
              className='mb-3 rounded-xl border border-black-200 bg-black-100 p-3 text-white'
            />
            {selected.length ? (
              <View className='mb-3'>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps='handled'
                >
                  {selected.map((item) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole='button'
                      accessibilityLabel={'Bỏ ' + item.name}
                      onPress={() => toggle(item.id)}
                      className='mr-2 flex-row items-center gap-2 rounded-full border border-secondary bg-secondary/10 px-3 py-2'
                    >
                      <Text className='text-xs text-secondary'>
                        {item.name}
                      </Text>
                      <Ionicons name='close' size={14} color='#FF9C01' />
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}
            <FlatList
              data={choices}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps='handled'
              ListEmptyComponent={
                <Text className='py-8 text-center text-gray-100'>
                  Không có chuyên mục phù hợp.
                </Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole='checkbox'
                  accessibilityState={{ checked: value.includes(item.id) }}
                  onPress={() => toggle(item.id)}
                  className='flex-row items-center gap-3 border-b border-black-200 py-4'
                >
                  <Text className='flex-1 text-sm text-white'>
                    {item.name}
                    {item.status === 'ARCHIVED' ? ' (Lưu trữ)' : ''}
                  </Text>
                  <Ionicons
                    name={
                      value.includes(item.id) ? 'checkbox' : 'square-outline'
                    }
                    size={23}
                    color={value.includes(item.id) ? '#FF9C01' : '#74748A'}
                  />
                </Pressable>
              )}
            />
            <ActionButton title='Xong' primary onPress={close} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  )
}
