import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import type { TagSelection } from '@/features/taxonomy/model/types'
import type { SortDirection } from '@/features/taxonomy/enums/SortDirection'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'

export default function TagGroupCard({
  group,
  tags,
  selection,
  disabled,
  showOrder,
  canMoveUp,
  canMoveDown,
  onEditGroup,
  onCreateTag,
  onToggleSelection,
  onSelectTag,
  onReorder
}: {
  group: TagGroupResponse
  tags: TagResponse[]
  selection: TagSelection | null
  disabled: boolean
  showOrder: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onEditGroup: () => void
  onCreateTag: () => void
  onToggleSelection: (action: TagSelection['action']) => void
  onSelectTag: (tag: TagResponse) => void
  onReorder: (direction: SortDirection) => void
}) {
  const owner = selection?.groupId === group.id
  const locked = selection !== null && !owner
  const controlsDisabled = disabled || selection !== null
  const archived = !group.interactive

  return (
    <View
      pointerEvents={locked ? 'none' : 'auto'}
      accessibilityElementsHidden={locked}
      importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
      className={`relative mb-3 overflow-hidden rounded-2xl border bg-black-100 p-3 ${owner ? 'border-secondary' : 'border-black-200'} ${locked ? 'opacity-30' : ''}`}
    >
      <View className='mb-2 flex-row items-center'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={`Sửa nhóm ${group.name}`}
          disabled={controlsDisabled}
          onPress={onEditGroup}
          className='min-h-10 flex-1 justify-center pr-2'
        >
          <View className='flex-row items-center gap-1'>
            <Text className='shrink font-psemibold text-base text-white'>
              {group.name}
            </Text>
            <Ionicons name='ellipsis-horizontal' size={14} color='#74748A' />
          </View>
        </Pressable>
        {showOrder ? (
          <View className='flex-row'>
            {(['UP', 'DOWN'] as const).map((direction) => {
              const blocked =
                controlsDisabled ||
                !(direction === 'UP' ? canMoveUp : canMoveDown)
              return (
                <Pressable
                  key={direction}
                  accessibilityRole='button'
                  accessibilityLabel={`Đưa nhóm ${group.name} ${direction === 'UP' ? 'lên' : 'xuống'}`}
                  disabled={blocked}
                  onPress={() => onReorder(direction)}
                  className='h-10 w-8 items-center justify-center'
                >
                  <Ionicons
                    name={direction === 'UP' ? 'arrow-up' : 'arrow-down'}
                    size={17}
                    color={blocked ? '#555567' : '#FF9C01'}
                  />
                </Pressable>
              )
            })}
          </View>
        ) : null}
        {(['edit', 'delete'] as const).map((action) => {
          const active = owner && selection?.action === action
          const blocked = disabled || (selection !== null && !active)
          return (
            <Pressable
              key={action}
              accessibilityRole='button'
              accessibilityLabel={`${active ? 'Hủy chọn' : 'Chọn'} thẻ để ${action === 'edit' ? 'sửa' : 'xóa'} trong ${group.name}`}
              accessibilityState={{ selected: active, disabled: blocked }}
              disabled={blocked}
              onPress={() => onToggleSelection(action)}
              className={`ml-1 h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-secondary/20' : ''}`}
            >
              <Ionicons
                name={action === 'edit' ? 'pencil' : 'close'}
                size={action === 'edit' ? 19 : 24}
                color={
                  blocked
                    ? '#555567'
                    : action === 'delete'
                      ? '#F87171'
                      : '#FF9C01'
                }
              />
            </Pressable>
          )
        })}
      </View>
      {owner ? (
        <Text
          accessibilityRole='alert'
          className='mb-3 text-xs leading-5 text-gray-100'
        >
          Chọn một thẻ để {selection?.action === 'edit' ? 'sửa' : 'xóa'}. Bấm
          lại icon để hủy.
        </Text>
      ) : null}
      <View className='flex-row flex-wrap gap-2'>
        {tags.map((tag) => (
          <Pressable
            key={tag.id}
            accessibilityRole={owner ? 'button' : 'text'}
            accessibilityLabel={`${owner ? (selection?.action === 'edit' ? 'Sửa ' : 'Xóa ') : ''}${tag.name}`}
            disabled={!owner || disabled}
            onPress={() => onSelectTag(tag)}
            className={`min-h-8 justify-center rounded-lg border px-3 py-1 ${owner && selection?.action === 'delete' ? 'border-red-400/50 bg-red-400/10' : owner ? 'border-secondary/50 bg-secondary/10' : 'border-black-200 bg-primary'} ${!tag.interactive ? 'opacity-50' : ''}`}
          >
            <Text className='text-xs text-white'>{tag.name}</Text>
          </Pressable>
        ))}
        {!tags.length ? (
          <Text className='py-1 text-xs text-gray-100'>
            Chưa có thẻ phù hợp.
          </Text>
        ) : null}
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={`Thêm thẻ vào ${group.name}`}
          disabled={controlsDisabled}
          onPress={onCreateTag}
          className={`min-h-8 flex-row items-center gap-1 rounded-lg border border-dashed border-black-200 px-2 py-1 ${controlsDisabled ? 'opacity-30' : ''}`}
        >
          <Ionicons name='add' size={15} color='#FF9C01' />
          <Text className='text-xs text-secondary'>Thêm thẻ</Text>
        </Pressable>
      </View>
      {archived ? (
        <View
          pointerEvents='none'
          accessibilityElementsHidden
          className='absolute inset-0 bg-gray-500/20'
        />
      ) : null}
    </View>
  )
}
