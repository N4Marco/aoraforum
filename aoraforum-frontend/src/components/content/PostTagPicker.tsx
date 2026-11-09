import { Pressable, Text, View } from 'react-native'

import type { Tag, TagGroup } from '@/types/taxonomy'

export default function PostTagPicker({
  tags,
  groups,
  selected,
  disabled,
  onChange
}: {
  tags: Tag[]
  groups: TagGroup[]
  selected: string[]
  disabled: boolean
  onChange: (ids: string[]) => void
}) {
  return (
    <View className='mb-5'>
      <Text className='mb-3 font-pmedium text-sm text-white'>
        Thẻ ({selected.length}/30)
      </Text>
      {selected
        .filter((id) => !tags.some((tag) => tag.id === id))
        .map((id) => (
          <Pressable
            key={id}
            disabled={disabled}
            onPress={() => onChange(selected.filter((value) => value !== id))}
            className='mb-2 self-start rounded-lg border border-red-400/40 px-3 py-2'
          >
            <Text className='text-xs text-red-300'>
              Gỡ thẻ không còn tồn tại ×
            </Text>
          </Pressable>
        ))}
      {groups.map((group) => (
        <View key={group.id} className='mb-3'>
          <Text className='mb-2 text-xs text-gray-100'>{group.name}</Text>
          <View className='flex-row flex-wrap gap-2'>
            {tags
              .filter((tag) => tag.groupId === group.id)
              .map((tag) => {
                const chosen = selected.includes(tag.id)
                const blocked =
                  disabled ||
                  (!chosen && (!tag.interactive || selected.length >= 30))

                return (
                  <Pressable
                    key={tag.id}
                    accessibilityRole='checkbox'
                    accessibilityState={{ checked: chosen, disabled: blocked }}
                    disabled={blocked}
                    onPress={() =>
                      onChange(
                        chosen
                          ? selected.filter((id) => id !== tag.id)
                          : [...selected, tag.id]
                      )
                    }
                    className={`rounded-lg border px-3 py-2 ${chosen ? 'border-secondary bg-secondary/10' : 'border-black-200'} ${blocked ? 'opacity-40' : ''}`}
                  >
                    <Text className='text-xs text-white'>{tag.name}</Text>
                  </Pressable>
                )
              })}
          </View>
        </View>
      ))}
    </View>
  )
}
