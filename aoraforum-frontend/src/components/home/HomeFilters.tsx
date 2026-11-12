import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { taxonomyApi } from '@/api/taxonomyApi'
import { postError } from '@/api/postApi'
import CategoryChoice from '@/components/taxonomy/CategoryChoice'
import PostTagPicker from '@/components/content/PostTagPicker'
import PostButton from '@/components/content/PostButton'
import type { Category, Tag, TagGroup } from '@/types/taxonomy'
import type { PostSort } from '@/types/post'

export interface HomeFilterValue {
  sort: PostSort
  timeRange: 'all' | 'day' | 'week' | 'month'
  from: string | null
  categoryId: string | null
  tagIds: string[]
}

export default function HomeFilters({
  value,
  onChange
}: {
  value: HomeFilterValue
  onChange: (value: HomeFilterValue) => void
}) {
  const insets = useSafeAreaInsets()
  const [visible, setVisible] = useState(false)
  const [draft, setDraft] = useState(value)
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [groups, setGroups] = useState<TagGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const count =
    Number(!!value.categoryId) +
    value.tagIds.length +
    Number(value.sort !== 'latest') +
    Number(value.timeRange !== 'all')

  useEffect(() => {
    let active = true
    Promise.all([
      taxonomyApi.categories(),
      taxonomyApi.tags(),
      taxonomyApi.tagGroups()
    ])
      .then(([nextCategories, nextTags, nextGroups]) => {
        if (active) {
          setCategories(nextCategories)
          setTags(nextTags)
          setGroups(nextGroups)
        }
      })
      .catch((failure) => {
        if (active) {
          setError(postError(failure))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [attempt])

  return (
    <>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={
          count ? `Bộ lọc, đang chọn ${count} điều kiện` : 'Bộ lọc bài viết'
        }
        accessibilityState={{ expanded: visible }}
        onPress={() => {
          setDraft(value)
          setVisible(true)
        }}
        className='h-11 min-w-12 flex-row items-center justify-center gap-1 border-l border-black-200 px-3'
      >
        <Ionicons
          name='options-outline'
          size={22}
          color={count ? '#FF9C01' : '#CDCDE0'}
        />
        {count ? (
          <Text className='font-psemibold text-xs text-secondary'>{count}</Text>
        ) : null}
      </Pressable>
      <Modal
        transparent
        visible={visible}
        animationType='slide'
        onRequestClose={() => setVisible(false)}
      >
        <View className='flex-1 justify-end bg-black/60'>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Đóng bộ lọc'
            onPress={() => setVisible(false)}
            className='absolute inset-0'
          />
          <View
            accessibilityViewIsModal
            className='rounded-t-3xl border border-black-200 bg-primary px-5 pt-4'
            style={{
              height: '80%',
              maxHeight: 720,
              paddingBottom: Math.max(insets.bottom, 16)
            }}
          >
            <View className='mb-4 flex-row items-center justify-between'>
              <Text className='font-psemibold text-lg text-white'>
                Lọc bài viết
              </Text>
              <Pressable
                accessibilityRole='button'
                accessibilityLabel='Đóng'
                onPress={() => setVisible(false)}
                className='h-10 w-10 items-center justify-center'
              >
                <Ionicons name='close' size={24} color='#CDCDE0' />
              </Pressable>
            </View>
            <ScrollView className='flex-1' keyboardShouldPersistTaps='handled'>
              {loading ? (
                <ActivityIndicator color='#FF9C01' />
              ) : error ? (
                <View className='gap-3'>
                  <Text className='text-red-300'>{error}</Text>
                  <PostButton
                    title='Thử lại'
                    onPress={() => {
                      setLoading(true)
                      setError(null)
                      setAttempt(attempt + 1)
                    }}
                  />
                </View>
              ) : (
                <>
                  <Text className='mb-2 font-pmedium text-sm text-white'>
                    Sắp xếp
                  </Text>
                  <View className='mb-5 flex-row flex-wrap gap-2'>
                    {(
                      [
                        { id: 'latest', name: 'Mới nhất' },
                        { id: 'trending24h', name: 'Thịnh hành 24 giờ' },
                        { id: 'trending7d', name: 'Thịnh hành 7 ngày' }
                      ] as const
                    ).map((item) => (
                      <Pressable
                        key={item.id}
                        accessibilityRole='radio'
                        accessibilityState={{ checked: draft.sort === item.id }}
                        onPress={() => setDraft({ ...draft, sort: item.id })}
                        className={`rounded-lg border px-3 py-2 ${draft.sort === item.id ? 'border-secondary bg-secondary/10' : 'border-black-200'}`}
                      >
                        <Text
                          className={`text-xs ${draft.sort === item.id ? 'text-secondary' : 'text-gray-100'}`}
                        >
                          {item.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text className='mb-2 font-pmedium text-sm text-white'>
                    Thời gian đăng
                  </Text>
                  <View className='mb-5 flex-row flex-wrap gap-2'>
                    {(
                      [
                        { id: 'all', name: 'Tất cả' },
                        { id: 'day', name: '24 giờ' },
                        { id: 'week', name: '7 ngày' },
                        { id: 'month', name: '30 ngày' }
                      ] as const
                    ).map((item) => (
                      <Pressable
                        key={item.id}
                        accessibilityRole='radio'
                        accessibilityState={{
                          checked: draft.timeRange === item.id
                        }}
                        onPress={() =>
                          setDraft({ ...draft, timeRange: item.id })
                        }
                        className={`rounded-lg border px-3 py-2 ${draft.timeRange === item.id ? 'border-secondary bg-secondary/10' : 'border-black-200'}`}
                      >
                        <Text
                          className={`text-xs ${draft.timeRange === item.id ? 'text-secondary' : 'text-gray-100'}`}
                        >
                          {item.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <CategoryChoice
                    label='Chuyên mục'
                    value={draft.categoryId}
                    options={categories}
                    emptyLabel='Tất cả chuyên mục'
                    disabled={false}
                    onChange={(categoryId) =>
                      setDraft({ ...draft, categoryId })
                    }
                  />
                  <Text className='mb-3 text-xs leading-5 text-gray-100'>
                    Lấy bài viết có ít nhất một trong các thẻ đã chọn. Không
                    chọn thẻ để xem tất cả.
                  </Text>
                  <PostTagPicker
                    tags={tags}
                    groups={groups}
                    selected={draft.tagIds}
                    disabled={false}
                    allowArchived
                    onChange={(tagIds) => setDraft({ ...draft, tagIds })}
                  />
                </>
              )}
            </ScrollView>
            <View className='mt-3 flex-row gap-3'>
              <View className='flex-1'>
                <PostButton
                  title='Bỏ bộ lọc'
                  onPress={() => {
                    onChange({
                      categoryId: null,
                      tagIds: [],
                      sort: 'latest',
                      timeRange: 'all',
                      from: null
                    })
                    setVisible(false)
                  }}
                />
              </View>
              <View className='flex-1'>
                <PostButton
                  title='Áp dụng'
                  primary
                  disabled={loading || !!error}
                  onPress={() => {
                    const days = { all: 0, day: 1, week: 7, month: 30 }[
                      draft.timeRange
                    ]
                    onChange({
                      ...draft,
                      from: days
                        ? new Date(Date.now() - days * 86400000).toISOString()
                        : null
                    })
                    setVisible(false)
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  )
}
