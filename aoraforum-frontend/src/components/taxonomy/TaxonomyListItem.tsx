import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import type { Category, Tag, SortDirection } from '@/types/taxonomy'

import CategoryTreeConnector from './CategoryTreeConnector'

interface TaxonomyListItemProps {
  item: Category | Tag
  depth: number
  branches: boolean[]
  isLast: boolean
  disabled: boolean
  deleting: boolean
  showOrder: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onEdit: () => void
  onTransfer: () => void
  onDelete: () => void
  onReorder: (direction: SortDirection) => void
}

export default function TaxonomyListItem({
  item,
  depth,
  branches,
  isLast,
  disabled,
  deleting,
  showOrder,
  canMoveUp,
  canMoveDown,
  onEdit,
  onTransfer,
  onDelete,
  onReorder
}: TaxonomyListItemProps) {
  const archived = item.interactive === false || item.status === 'ARCHIVED'
  return (
    <View className='flex-row pb-2'>
      <CategoryTreeConnector
        depth={depth}
        branches={branches}
        isLast={isLast}
      />
      <View className='relative flex-1 overflow-hidden rounded-xl border border-black-200 bg-black-100'>
        <View className={`p-3 ${archived ? 'opacity-50' : ''}`}>
          <View className='flex-row items-start gap-2'>
            <View className='flex-1'>
              <Text className='font-psemibold text-base text-white'>
                {item.name}
              </Text>
              {'parentId' in item && item.description ? (
                <Text
                  numberOfLines={3}
                  className='mt-1 text-xs leading-5 text-gray-100'
                >
                  {item.description}
                </Text>
              ) : null}
            </View>
            {showOrder ? (
              <View className='flex-row'>
                <Pressable
                  accessibilityRole='button'
                  accessibilityLabel={`Đưa ${item.name} lên`}
                  disabled={disabled || !canMoveUp}
                  onPress={() => onReorder('UP')}
                  className='h-10 w-10 items-center justify-center'
                >
                  <Ionicons
                    name='arrow-up'
                    size={19}
                    color={!disabled && canMoveUp ? '#FF9C01' : '#555567'}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole='button'
                  accessibilityLabel={`Đưa ${item.name} xuống`}
                  disabled={disabled || !canMoveDown}
                  onPress={() => onReorder('DOWN')}
                  className='h-10 w-10 items-center justify-center'
                >
                  <Ionicons
                    name='arrow-down'
                    size={19}
                    color={!disabled && canMoveDown ? '#FF9C01' : '#555567'}
                  />
                </Pressable>
              </View>
            ) : null}
          </View>
          <View className='mt-1 flex-row flex-wrap gap-x-5'>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel={`Sửa ${item.name}`}
              disabled={disabled}
              onPress={onEdit}
              className='min-h-10 justify-center'
            >
              <Text className='font-pmedium text-xs text-secondary'>
                Chỉnh sửa
              </Text>
            </Pressable>
            {'parentId' in item ? (
              <Pressable
                accessibilityRole='button'
                accessibilityLabel={`Chuyển dữ liệu ${item.name}`}
                disabled={disabled}
                onPress={onTransfer}
                className='min-h-10 justify-center'
              >
                <Text className='font-pmedium text-xs text-blue-300'>
                  Chuyển
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole='button'
              accessibilityLabel={`Xóa ${item.name}`}
              disabled={disabled}
              onPress={onDelete}
              className='min-h-10 justify-center'
            >
              <Text className='font-pmedium text-xs text-red-300'>
                {deleting ? 'Đang xóa...' : 'Xóa'}
              </Text>
            </Pressable>
          </View>
        </View>
        {archived ? (
          <View
            pointerEvents='none'
            accessibilityElementsHidden
            className='absolute inset-0 bg-gray-500/20'
          />
        ) : null}
      </View>
    </View>
  )
}
