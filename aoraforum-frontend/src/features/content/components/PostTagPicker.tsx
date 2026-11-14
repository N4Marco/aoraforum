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

import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'
import { toSlug } from '@/features/taxonomy/lib/taxonomy'
import ActionButton from '@/shared/ui/ActionButton'

export default function PostTagPicker({
  tags,
  groups,
  selected,
  disabled,
  onChange,
  allowArchived = false
}: {
  tags: TagResponse[]
  groups: TagGroupResponse[]
  selected: string[]
  disabled: boolean
  onChange: (ids: string[]) => void
  allowArchived?: boolean
}) {
  const insets = useSafeAreaInsets()
  const [visible, setVisible] = useState(false)
  const [query, setQuery] = useState('')
  const [groupId, setGroupId] = useState<string | null>(null)
  const [selectedOnly, setSelectedOnly] = useState(false)
  const tagById = new Map(tags.map((tag) => [tag.id, tag]))
  const groupNames = new Map(groups.map((group) => [group.id, group.name]))
  const selectedByGroup = new Map<string, number>()
  for (const id of selected) {
    const group = tagById.get(id)?.groupId
    if (group) {
      selectedByGroup.set(group, (selectedByGroup.get(group) ?? 0) + 1)
    }
  }

  const search = toSlug(query.trim())
  const choices = [
    ...tags.map((tag) => ({
      ...tag,
      groupName: groupNames.get(tag.groupId) ?? 'Chưa phân nhóm'
    })),
    ...selected
      .filter((id) => !tagById.has(id))
      .map((id) => ({
        id,
        name: 'Thẻ không còn tồn tại',
        groupId: null,
        groupName: 'Đã bị xóa',
        interactive: false
      }))
  ].filter((tag) => {
    if (groupId && tag.groupId !== groupId) {
      return false
    }

    if (selectedOnly && !selected.includes(tag.id)) {
      return false
    }

    return !search || toSlug(tag.name + ' ' + tag.groupName).includes(search)
  })
  const groupOptions = [{ id: null, name: 'Tất cả' }, ...groups]

  const close = () => {
    setVisible(false)
    setQuery('')
    setGroupId(null)
    setSelectedOnly(false)
  }

  const toggle = (id: string) => {
    if (disabled) {
      return
    }

    if (selected.includes(id)) {
      onChange(selected.filter((value) => value !== id))
    } else if (
      selected.length < 30 &&
      tagById.has(id) &&
      (allowArchived || tagById.get(id)?.interactive)
    ) {
      onChange([...selected, id])
    }
  }

  return (
    <View className='mb-5'>
      <View className='mb-3 flex-row items-center justify-between'>
        <Text className='font-pmedium text-sm text-white'>Thẻ bài viết</Text>
        <Text className='text-xs text-gray-100'>{selected.length}/30</Text>
      </View>
      {selected.length ? (
        <View className='mb-3 flex-row flex-wrap gap-2'>
          {selected.slice(0, 5).map((id) => (
            <Pressable
              key={id}
              accessibilityRole='button'
              accessibilityLabel={`Gỡ thẻ ${tagById.get(id)?.name ?? 'không còn tồn tại'}`}
              disabled={disabled}
              onPress={() => toggle(id)}
              className='max-w-full flex-row items-center gap-2 rounded-lg border border-secondary/40 bg-secondary/10 px-3 py-2'
            >
              <Text
                numberOfLines={1}
                className='max-w-60 text-xs text-secondary'
              >
                {tagById.get(id)?.name ?? 'Thẻ không còn tồn tại'}
              </Text>
              <Ionicons name='close' size={14} color='#FF9C01' />
            </Pressable>
          ))}
          {selected.length > 5 ? (
            <Pressable
              accessibilityRole='button'
              disabled={disabled}
              onPress={() => {
                setSelectedOnly(true)
                setVisible(true)
              }}
              className='rounded-lg border border-black-200 px-3 py-2'
            >
              <Text className='text-xs text-gray-100'>
                +{selected.length - 5} thẻ
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <Pressable
        accessibilityRole='button'
        accessibilityState={{ disabled, expanded: visible }}
        disabled={disabled}
        onPress={() => setVisible(true)}
        className='min-h-12 flex-row items-center gap-3 rounded-xl border border-black-200 bg-black-100 px-4'
      >
        <Ionicons name='pricetags-outline' size={20} color='#FF9C01' />
        <Text className='flex-1 text-sm text-white'>Tìm và chọn thẻ</Text>
        <Ionicons name='chevron-forward' size={18} color='#74748A' />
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
            accessibilityLabel='Đóng chọn thẻ'
            onPress={close}
            className='absolute inset-0'
          />
          <View
            accessibilityViewIsModal
            style={{
              height: '82%',
              maxHeight: 760,
              paddingBottom: Math.max(insets.bottom, 16)
            }}
            className='rounded-t-3xl border border-black-200 bg-primary px-5 pt-4'
          >
            <View className='mb-3 flex-row items-center justify-between'>
              <Text
                accessibilityRole='header'
                className='font-psemibold text-lg text-white'
              >
                Chọn thẻ ({selected.length}/30)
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
            <View className='mb-3'>
              <Text className='mb-2 text-xs text-gray-100'>Đã chọn</Text>
              <FlatList
                horizontal
                data={selected}
                keyExtractor={(id) => id}
                keyboardShouldPersistTaps='handled'
                showsHorizontalScrollIndicator={false}
                bounces={false}
                overScrollMode='never'
                style={{ height: 40, flexGrow: 0 }}
                contentContainerStyle={{ gap: 8 }}
                ListEmptyComponent={
                  <Text className='py-2 text-sm text-gray-100'>
                    Chưa chọn thẻ.
                  </Text>
                }
                renderItem={({ item: id }) => (
                  <Pressable
                    accessibilityRole='button'
                    accessibilityLabel={`Gỡ thẻ ${tagById.get(id)?.name ?? 'không còn tồn tại'}`}
                    onPress={() => toggle(id)}
                    className='flex-row items-center gap-2 rounded-lg border border-secondary/40 bg-secondary/10 px-3'
                  >
                    <Text
                      numberOfLines={1}
                      className='max-w-52 text-xs text-secondary'
                    >
                      {tagById.get(id)?.name ?? 'Thẻ không còn tồn tại'}
                    </Text>
                    <Ionicons name='close' size={15} color='#FF9C01' />
                  </Pressable>
                )}
              />
            </View>
            <View className='mb-3 flex-row items-center gap-2 rounded-xl border border-black-200 bg-black-100 px-4'>
              <Ionicons name='search' size={18} color='#74748A' />
              <TextInput
                accessibilityLabel='Tìm thẻ hoặc nhóm thẻ'
                placeholder='Tìm tên thẻ hoặc nhóm thẻ'
                placeholderTextColor='#74748A'
                value={query}
                onChangeText={setQuery}
                autoCorrect={false}
                className='min-h-12 flex-1 text-sm text-white'
              />
            </View>
            <FlatList
              horizontal
              data={groupOptions}
              keyExtractor={(item) => item.id ?? 'all'}
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps='handled'
              bounces={false}
              overScrollMode='never'
              initialNumToRender={6}
              windowSize={3}
              style={{ height: 48, flexGrow: 0 }}
              contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
              renderItem={({ item }) => {
                const count = item.id
                  ? (selectedByGroup.get(item.id) ?? 0)
                  : selected.length

                return (
                  <Pressable
                    accessibilityRole='radio'
                    accessibilityLabel={`${item.name}, đã chọn ${count} thẻ`}
                    accessibilityState={{ checked: item.id === groupId }}
                    onPress={() => setGroupId(item.id)}
                    className={`justify-center rounded-lg border py-2 pl-3 pr-7 ${item.id === groupId ? 'border-secondary bg-secondary/10' : 'border-black-200'}`}
                  >
                    <Text
                      className={`text-xs ${item.id === groupId ? 'text-secondary' : 'text-gray-100'}`}
                    >
                      {item.name}
                    </Text>
                    <View
                      className={`absolute right-1 top-1 min-w-4 items-center rounded-full px-1 ${count ? 'bg-secondary' : 'bg-black-200'}`}
                    >
                      <Text
                        className={`text-[10px] leading-4 ${count ? 'font-psemibold text-primary' : 'text-gray-100'}`}
                      >
                        {count}
                      </Text>
                    </View>
                  </Pressable>
                )
              }}
            />
            <View className='my-2 flex-row items-center justify-between'>
              <Text className='text-xs text-gray-100'>
                {choices.length} kết quả
              </Text>
              <Pressable
                accessibilityRole='checkbox'
                accessibilityState={{ checked: selectedOnly }}
                onPress={() => setSelectedOnly(!selectedOnly)}
                className='flex-row items-center gap-2 py-2'
              >
                <Ionicons
                  name={selectedOnly ? 'checkbox' : 'square-outline'}
                  size={18}
                  color={selectedOnly ? '#FF9C01' : '#74748A'}
                />
                <Text className='text-xs text-gray-100'>Chỉ thẻ đã chọn</Text>
              </Pressable>
            </View>
            <FlatList
              data={choices}
              style={{ flex: 1 }}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps='handled'
              keyboardDismissMode='on-drag'
              bounces={false}
              overScrollMode='never'
              initialNumToRender={12}
              windowSize={5}
              contentContainerStyle={{ paddingBottom: 12 }}
              extraData={selected}
              ListEmptyComponent={
                <Text className='py-8 text-center text-sm text-gray-100'>
                  Không tìm thấy thẻ phù hợp.
                </Text>
              }
              renderItem={({ item }) => {
                const chosen = selected.includes(item.id)
                const blocked =
                  !chosen &&
                  ((!allowArchived && !item.interactive) ||
                    selected.length >= 30)

                return (
                  <Pressable
                    accessibilityRole='checkbox'
                    accessibilityState={{ checked: chosen, disabled: blocked }}
                    disabled={blocked}
                    onPress={() => toggle(item.id)}
                    className={`min-h-16 flex-row items-center gap-3 border-b border-black-200 py-3 ${blocked ? 'opacity-40' : ''}`}
                  >
                    <View className='flex-1'>
                      <Text className='font-pmedium text-sm text-white'>
                        {item.name}
                      </Text>
                      <Text className='mt-1 text-xs text-gray-100'>
                        {item.groupName}
                      </Text>
                    </View>
                    <Ionicons
                      name={chosen ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={chosen ? '#FF9C01' : '#74748A'}
                    />
                  </Pressable>
                )
              }}
            />
            {selected.length >= 30 ? (
              <Text className='mb-3 text-xs text-secondary'>
                Đã chọn đủ 30 thẻ. Bỏ một thẻ để chọn thẻ khác.
              </Text>
            ) : null}
            <ActionButton title='Xong' onPress={close} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}
